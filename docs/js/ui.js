
import { CONFIG } from "./config.js";
import { el, escapeHTML, pct } from "./utils.js";
import { metadataCoverage } from "./data.js?v=35.2";

let table = null;

export function clearView() {
  if (table) {
    table.destroy();
    table = null;
  }

  el("viewContent").replaceChildren();
}

export function formatNumber(value, decimals = 0) {
  if (value == null || !Number.isFinite(Number(value))) {
    return "—";
  }

  return Number(value).toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

export function textColumn(title, data) {
  return {
    title,
    data,
    defaultContent: "—",
    render: DataTable.render.text()
  };
}

export function numberColumn(title, data, decimals = 0) {
  return {
    title,
    data,
    defaultContent: "—",

    render(value, type) {
      if (type === "display") {
        return formatNumber(value, decimals);
      }

      return value;
    }
  };
}

export function percentColumn(title, data) {
  return {
    title,
    data,
    defaultContent: "—",

    render(value, type) {
      return type === "display"
        ? pct(value)
        : value;
    }
  };
}

export function notice(message, parent = el("viewContent")) {
  const node = document.createElement("div");

  node.className = "notice";
  node.textContent = message;

  parent.append(node);

  return node;
}

export function coverageNotice(plays, field) {
  const coverage = metadataCoverage(plays);

  const count = coverage[field] ?? coverage.covered;

  notice(
    `Cobertura BGG: ${count} de ${coverage.total} partidas. ` +
    "Registros sem informação não são considerados como zero."
  );
}

export function section(title, parent = el("viewContent")) {
  const node = document.createElement("section");

  node.className = "panel";

  const heading = document.createElement("h3");
  heading.textContent = title;

  node.append(heading);
  parent.append(node);

  return node;
}

export function metricCards(items, parent = el("viewContent")) {
  const grid = document.createElement("div");

  grid.className = "metric-grid";

  for (const [label, value] of items) {
    const card = document.createElement("div");

    card.className = "metric-card";

    card.innerHTML = `
      <div class="metric-label">${escapeHTML(label)}</div>
      <div class="metric-value">${escapeHTML(value ?? "—")}</div>
    `;

    grid.append(card);
  }

  parent.append(grid);

  return grid;
}

export function simpleTable(columns, rows) {
  const wrapper = document.createElement("div");
  wrapper.className = "table-scroll";

  const node = document.createElement("table");
  node.className = "detail-table";

  const head = node.createTHead().insertRow();

  for (const column of columns) {
    const th = document.createElement("th");

    th.textContent = column.title;

    head.append(th);
  }

  const body = node.createTBody();

  for (const row of rows) {
    const tr = body.insertRow();

    for (const column of columns) {
      const value = row[column.data];

      tr.insertCell().textContent =
        column.format
          ? column.format(value)
          : value ?? "—";
    }
  }

  wrapper.append(node);

  return wrapper;
}

export function renderTable({
  rows,
  columns,
  order = [[0, "asc"]],
  details = null,
  parent = el("viewContent")
}) {
  const wrapper = document.createElement("div");

  wrapper.className = "table-scroll";

  const node = document.createElement("table");

  node.id = "tabela";
  node.className = "display compact stripe";
  node.style.width = "100%";

  wrapper.append(node);
  parent.append(wrapper);

  const finalColumns = details
    ? [
        {
          title: "",
          data: null,
          defaultContent: "+",
          className: "expand-cell",
          orderable: false,
          searchable: false,
          width: "24px"
        },
        ...columns
      ]
    : columns;

  table = new DataTable(node, {
    data: rows,
    columns: finalColumns,

    order: details
      ? order.map(([index, direction]) => [
          index + 1,
          direction
        ])
      : order,

    pageLength: CONFIG.table.pageLength,
    lengthMenu: CONFIG.table.lengthMenu,

    autoWidth: false,
    deferRender: true,

    language: {
      search: "Buscar:",
      lengthMenu: "Exibir _MENU_ registros",
      info: "_START_–_END_ de _TOTAL_ registros",
      infoEmpty: "Nenhum registro",
      infoFiltered: "(filtrado de _MAX_ registros)",
      zeroRecords: "Nenhum resultado encontrado",
      emptyTable: "Nenhum dado disponível",
      paginate: {
        first: "Primeira",
        last: "Última",
        next: "Próxima",
        previous: "Anterior"
      }
    }
  });

  if (details) {
    node.addEventListener("click", event => {
      const cell = event.target.closest(".expand-cell");

      if (!cell) return;

      const tr = cell.closest("tr");
      const row = table.row(tr);
      const data = row.data();

      if (!data) return;

      if (row.child.isShown()) {
        row.child.hide();
        cell.textContent = "+";
      } else {
        row.child(details(data)).show();
        cell.textContent = "−";
      }
    });
  }

  return table;
}
