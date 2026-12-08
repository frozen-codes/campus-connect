import { useEffect, useRef } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';

Chart.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  DoughnutController,
  Legend,
  LinearScale,
  Tooltip
);

interface StatusChartProps {
  data: Array<{ status: string; count: number }>;
}

export function ApplicationStatusChart({ data }: StatusChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const order = ['Applied', 'Under Review', 'Shortlisted', 'Selected', 'Rejected'];
    const map = new Map(data.map((d) => [d.status, d.count]));
    const labels = order;
    const values = order.map((s) => map.get(s) || 0);

    chartRef.current = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: [
              '#64748B', // Applied - slate
              '#D97706', // Under Review - amber
              '#1D4ED8', // Shortlisted - cobalt blue
              '#16A34A', // Selected - emerald
              '#DC2626', // Rejected - crimson
            ],
            borderWidth: 2,
            borderColor: '#FFFFFF',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 12,
              padding: 16,
              color: '#334155',
              font: {
                family: 'Public Sans, sans-serif',
                size: 12,
              },
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [data]);

  return (
    <div className="h-72 w-full relative">
      <canvas ref={canvasRef} />
    </div>
  );
}

interface CategoryChartProps {
  data: Array<{ category: string; count: number }>;
}

export function CategoryApplicationsChart({ data }: CategoryChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const labels = data.map((d) => d.category);
    const values = data.map((d) => d.count);

    chartRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Applications',
            data: values,
            backgroundColor: '#1E3A8A',
            borderRadius: 6,
            maxBarThickness: 36,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#475569',
              font: { family: 'Public Sans, sans-serif', size: 11 },
            },
          },
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              color: '#475569',
              font: { family: 'JetBrains Mono, monospace', size: 11 },
            },
            grid: {
              color: '#E2E8F0',
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [data]);

  return (
    <div className="h-72 w-full relative">
      <canvas ref={canvasRef} />
    </div>
  );
}
