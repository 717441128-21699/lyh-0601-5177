import io
import os
from pathlib import Path
from typing import Dict, List, Optional, Any
from datetime import datetime

import numpy as np

from ..config import settings
from ..models import SimulationTask, PulsationMode
from sqlalchemy.orm import Session

try:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.lib import colors
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image, Table, TableStyle
    from reportlab.graphics.shapes import Drawing
    from reportlab.graphics.charts.lineplots import LinePlot
    from reportlab.graphics.charts.barcharts import VerticalBarChart
    REPORTLAB_AVAILABLE = True
except ImportError:
    REPORTLAB_AVAILABLE = False

try:
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib.figure import Figure
    MATPLOTLIB_AVAILABLE = True
except ImportError:
    MATPLOTLIB_AVAILABLE = False


class ReportService:
    def __init__(self, db: Session):
        self.db = db

    def generate_report(self, task_id: str) -> Optional[Path]:
        task = self.db.query(SimulationTask).filter(
            SimulationTask.id == task_id
        ).first()
        
        if not task:
            return None
        
        modes = self.db.query(PulsationMode).filter(
            PulsationMode.task_id == task_id
        ).all()
        
        report_path = settings.report_dir / f"report_{task_id}.pdf"
        
        if REPORTLAB_AVAILABLE and MATPLOTLIB_AVAILABLE:
            self._generate_pdf_report(task, modes, report_path)
        else:
            self._generate_text_report(task, modes, report_path)
        
        return report_path

    def _generate_pdf_report(self, task: SimulationTask, 
                              modes: List[PulsationMode],
                              output_path: Path):
        doc = SimpleDocTemplate(
            str(output_path),
            pagesize=A4,
            rightMargin=2 * cm,
            leftMargin=2 * cm,
            topMargin=2 * cm,
            bottomMargin=2 * cm,
        )
        
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=18,
            textColor=colors.HexColor('#0a1628'),
            spaceAfter=12,
            alignment=1,
        )
        heading_style = ParagraphStyle(
            'CustomHeading',
            parent=styles['Heading2'],
            fontSize=14,
            textColor=colors.HexColor('#00d4ff'),
            spaceAfter=8,
            spaceBefore=16,
        )
        body_style = styles['Normal']
        body_style.fontSize = 10
        body_style.leading = 14
        
        story = []
        
        story.append(Paragraph("高精度星震学模拟报告", title_style))
        story.append(Paragraph(f"任务名称: {task.name}", body_style))
        story.append(Paragraph(f"任务ID: {task.id}", body_style))
        story.append(Paragraph(f"生成时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", body_style))
        story.append(Spacer(1, 0.5 * cm))
        
        story.append(Paragraph("一、恒星基本参数", heading_style))
        
        params_data = [
            ["参数", "数值", "单位"],
            ["光度", f"{task.stellar_params.luminosity:.3f}", "L☉"],
            ["有效温度", f"{task.stellar_params.effective_temp:.0f}", "K"],
            ["金属丰度", f"{task.stellar_params.metallicity:.2f}", "[Fe/H]"],
            ["自转速率", f"{task.stellar_params.rotation_rate:.2f}", "km/s"],
            ["质量", f"{task.stellar_params.mass:.3f}", "M☉"],
            ["半径", f"{task.stellar_params.radius:.3f}", "R☉"],
            ["恒星类型", task.stellar_params.star_type or "未分类", ""],
            ["演化阶段", task.stellar_params.evolution_stage or "未知", ""],
        ]
        
        params_table = Table(params_data, colWidths=[5 * cm, 4 * cm, 3 * cm])
        params_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0a1628')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
            ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f0f8ff')),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.gray),
        ]))
        story.append(params_table)
        
        story.append(Paragraph("二、高级模拟参数", heading_style))
        
        adv_data = [
            ["参数", "数值"],
            ["混合长度参数 α", f"{task.advanced_params.mixing_length:.2f}"],
            ["对流超射", f"{task.advanced_params.convective_overshoot:.4f}"],
            ["扩散系数", f"{task.advanced_params.diffusion_coefficient:.6f}"],
            ["初始氦丰度", f"{task.advanced_params.initial_helium:.3f}"],
        ]
        
        adv_table = Table(adv_data, colWidths=[6 * cm, 6 * cm])
        adv_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0a1628')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
            ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f0f8ff')),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.gray),
        ]))
        story.append(adv_table)
        
        story.append(Paragraph("三、模拟结果摘要", heading_style))
        
        summary_data = [
            ["指标", "数值"],
            ["模拟状态", task.status],
            ["进度", f"{task.progress:.1f}%"],
            ["基频", f"{task.base_frequency:.2f} μHz" if task.base_frequency else "N/A"],
            ["频率偏差", f"{task.frequency_deviation*100:.4f}%" if task.frequency_deviation else "N/A"],
            ["收敛迭代次数", f"{task.convergence_iterations}"],
            ["脉动模式数", f"{len(modes)}"],
            ["重启次数", f"{task.restart_count}"],
        ]
        
        summary_table = Table(summary_data, colWidths=[6 * cm, 6 * cm])
        summary_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0a1628')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
            ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f0f8ff')),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.gray),
        ]))
        story.append(summary_table)
        
        story.append(Paragraph("四、脉动模式列表", heading_style))
        
        if modes:
            mode_data = [["序号", "频率 (μHz)", "l", "n", "类型", "振幅", "寿命 (天)"]]
            for i, mode in enumerate(modes[:20], 1):
                mode_data.append([
                    str(i),
                    f"{mode.frequency:.3f}",
                    str(mode.l_value),
                    str(mode.n_value),
                    mode.mode_type or "-",
                    f"{mode.amplitude:.2f}" if mode.amplitude else "-",
                    f"{mode.lifetime:.1f}" if mode.lifetime else "-",
                ])
            
            mode_table = Table(mode_data, colWidths=[1.5*cm, 2.5*cm, 1*cm, 1*cm, 1.5*cm, 2*cm, 2.5*cm])
            mode_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0a1628')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 8),
                ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f0f8ff')),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.gray),
            ]))
            story.append(mode_table)
            
            if len(modes) > 20:
                story.append(Spacer(1, 0.3 * cm))
                story.append(Paragraph(f"... 共 {len(modes)} 个模式，仅显示前 20 个", body_style))
        else:
            story.append(Paragraph("暂无脉动模式数据", body_style))
        
        doc.build(story)

    def _generate_text_report(self, task: SimulationTask, 
                               modes: List[PulsationMode],
                               output_path: Path):
        with open(output_path, 'w', encoding='utf-8') as f:
            f.write("=" * 60 + "\n")
            f.write("        高精度星震学模拟报告\n")
            f.write("=" * 60 + "\n\n")
            
            f.write(f"任务名称: {task.name}\n")
            f.write(f"任务ID: {task.id}\n")
            f.write(f"生成时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n\n")
            
            f.write("-" * 60 + "\n")
            f.write("一、恒星基本参数\n")
            f.write("-" * 60 + "\n")
            f.write(f"  光度:         {task.stellar_params.luminosity:.3f} L☉\n")
            f.write(f"  有效温度:     {task.stellar_params.effective_temp:.0f} K\n")
            f.write(f"  金属丰度:     {task.stellar_params.metallicity:.2f} [Fe/H]\n")
            f.write(f"  自转速率:     {task.stellar_params.rotation_rate:.2f} km/s\n")
            f.write(f"  质量:         {task.stellar_params.mass:.3f} M☉\n")
            f.write(f"  半径:         {task.stellar_params.radius:.3f} R☉\n")
            f.write(f"  恒星类型:     {task.stellar_params.star_type or '未分类'}\n")
            f.write(f"  演化阶段:     {task.stellar_params.evolution_stage or '未知'}\n\n")
            
            f.write("-" * 60 + "\n")
            f.write("二、高级模拟参数\n")
            f.write("-" * 60 + "\n")
            f.write(f"  混合长度参数 α: {task.advanced_params.mixing_length:.2f}\n")
            f.write(f"  对流超射:       {task.advanced_params.convective_overshoot:.4f}\n")
            f.write(f"  扩散系数:       {task.advanced_params.diffusion_coefficient:.6f}\n")
            f.write(f"  初始氦丰度:     {task.advanced_params.initial_helium:.3f}\n\n")
            
            f.write("-" * 60 + "\n")
            f.write("三、模拟结果摘要\n")
            f.write("-" * 60 + "\n")
            f.write(f"  模拟状态:       {task.status}\n")
            f.write(f"  进度:           {task.progress:.1f}%\n")
            f.write(f"  基频:           {task.base_frequency:.2f} μHz\n" if task.base_frequency else "  基频:           N/A\n")
            f.write(f"  频率偏差:       {task.frequency_deviation*100:.4f}%\n" if task.frequency_deviation else "  频率偏差:       N/A\n")
            f.write(f"  收敛迭代次数:   {task.convergence_iterations}\n")
            f.write(f"  脉动模式数:     {len(modes)}\n")
            f.write(f"  重启次数:       {task.restart_count}\n\n")
            
            f.write("-" * 60 + "\n")
            f.write("四、脉动模式列表\n")
            f.write("-" * 60 + "\n")
            f.write(f"  {'序号':<5} {'频率(μHz)':<12} {'l':<4} {'n':<6} {'类型':<6} {'振幅':<10} {'寿命(天)':<10}\n")
            
            for i, mode in enumerate(modes[:30], 1):
                f.write(f"  {i:<5} {mode.frequency:<12.3f} {mode.l_value:<4} {mode.n_value:<6} "
                       f"{(mode.mode_type or '-'):<6} "
                       f"{(f'{mode.amplitude:.2f}' if mode.amplitude else '-'):<10} "
                       f"{(f'{mode.lifetime:.1f}' if mode.lifetime else '-'):<10}\n")
            
            if len(modes) > 30:
                f.write(f"\n  ... 共 {len(modes)} 个模式，仅显示前 30 个\n")
        
        txt_path = output_path.with_suffix('.txt')
        os.rename(output_path, txt_path)
        output_path = txt_path

    def export_data(self, task_id: str, format: str = "csv") -> Optional[Path]:
        modes = self.db.query(PulsationMode).filter(
            PulsationMode.task_id == task_id
        ).all()
        
        if not modes:
            return None
        
        if format == "csv":
            return self._export_csv(task_id, modes)
        elif format == "json":
            return self._export_json(task_id, modes)
        else:
            return None

    def _export_csv(self, task_id: str, modes: List[PulsationMode]) -> Path:
        output_path = settings.report_dir / f"modes_{task_id}.csv"
        
        with open(output_path, 'w', encoding='utf-8') as f:
            f.write("frequency,l_value,n_value,mode_type,amplitude,lifetime,inertia\n")
            
            for mode in modes:
                f.write(f"{mode.frequency},{mode.l_value},{mode.n_value},"
                       f"{mode.mode_type or ''},{mode.amplitude or ''},"
                       f"{mode.lifetime or ''},{mode.inertia or ''}\n")
        
        return output_path

    def _export_json(self, task_id: str, modes: List[PulsationMode]) -> Path:
        import json
        
        output_path = settings.report_dir / f"modes_{task_id}.json"
        
        data = [
            {
                "frequency": m.frequency,
                "l_value": m.l_value,
                "n_value": m.n_value,
                "mode_type": m.mode_type,
                "amplitude": m.amplitude,
                "lifetime": m.lifetime,
                "inertia": m.inertia,
            }
            for m in modes
        ]
        
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        
        return output_path
