
import { section } from "./ui.js?v=40.2";

const instances = [];

const COLORS = [
  "#60a5fa",
  "#facc15",
  "#34d399",
  "#f472b6",
  "#a78bfa",
  "#fb923c",
  "#22d3ee",
  "#f87171",
  "#a3e635",
  "#94a3b8"
];

export function clearCharts() {
  for (const chart of instances) {
    chart.destroy();
  }

  instances.length = 0;
}

export function createChart({
  title,
  type = "bar",
  labels,
  datasets,
  horizontal = false,
  stacked = false,
  min = null,
  max = null,
  parent
}) {
  const panel = section(title, parent);

  if (typeof Chart === "undefined") {
    panel.append("Biblioteca de gráficos indisponível.");
    return null;
  }

  const wrapper = document.createElement("div");
  wrapper.className = "chart-container";

  if (horizontal) {
    wrapper.style.height =
      `${Math.max(260, labels.length * 34 + 70)}px`;
  }

  const canvas = document.createElement("canvas");

  wrapper.append(canvas);
  panel.append(wrapper);

  const normalizedDatasets = datasets.map((dataset, index) => {
    const color = COLORS[index % COLORS.length];

    return {
      borderColor: color,
      backgroundColor: color + "AA",
      borderWidth: 2,
      tension: 0.25,
      pointRadius: 3,
      borderRadius: 4,
      spanGaps: false,
      ...dataset
    };
  });

  const isCircular = ["pie", "doughnut"].includes(type);

  const valueScale = horizontal ? "x" : "y";

  const scales = {
    x: {
      stacked,
      ticks: { color: "#cbd5e1" },
      grid: { color: "#ffffff12" }
    },
    y: {
      stacked,
      ticks: { color: "#cbd5e1" },
      grid: { color: "#ffffff12" }
    }
  };

  if (min != null) scales[valueScale].min = min;
  if (max != null) scales[valueScale].max = max;

  if (type === "bar" && min == null) {
    scales[valueScale].beginAtZero = true;
  }

  const chart = new Chart(canvas, {
    type,

    data: {
      labels,
      datasets: normalizedDatasets
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      indexAxis: horizontal ? "y" : "x",

      interaction: {
        mode: "nearest",
        intersect: false
      },

      plugins: {
        legend: {
          display: datasets.length > 1 || isCircular,
          labels: {
            color: "#e2e8f0"
          }
        }
      },

      ...(isCircular ? {} : { scales })
    }
  });

  instances.push(chart);

  return chart;
}

export function rankingChart(
  title,
  rows,
  labelKey,
  valueKey,
  parent,
  limit = 10
) {
  const top = [...rows]
    .filter(row => Number.isFinite(row[valueKey]))
    .sort((a, b) => b[valueKey] - a[valueKey])
    .slice(0, limit);

  return createChart({
    title,
    parent,
    horizontal: true,

    labels: top.map(row => row[labelKey]),

    datasets: [
      {
        label: title,
        data: top.map(row => row[valueKey])
      }
    ]
  });
}
