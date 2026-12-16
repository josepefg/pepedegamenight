
import { CONFIG } from "./config.js?v=40.2";
import { el, escapeHTML, pct } from "./utils.js?v=40.2";
import { metadataCoverage } from "./data.js?v=40.2";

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
    render: (value, type) => type === "display" ? escapeHTML(value ?? "—") : value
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

  if (typeof globalThis.DataTable !== "function" || !globalThis.jQuery) {
    wrapper.before(Object.assign(document.createElement("p"), {className:"notice", textContent:"Biblioteca de tabelas indisponível. Exibindo tabela básica com busca e ordenação."}));
    const search = document.createElement("input"); search.className="fallback-search"; search.type="search"; search.placeholder="Buscar registros"; search.setAttribute("aria-label","Buscar registros"); wrapper.before(search);
    node.classList.add("fallback-table");
    const head=node.createTHead().insertRow(), body=node.createTBody();
    let sorting=order.map(x=>[...x]);
    const value=(r,c)=>r[c.data];
    const display=(r,c)=>c.render ? c.render(value(r,c),"display",r) : value(r,c);
    const draw=()=>{
      body.replaceChildren();
      const q=search.value.toLocaleLowerCase("pt-BR");
      const list=rows.filter(r=>columns.some(c=>String(value(r,c)??"").toLocaleLowerCase("pt-BR").includes(q))).sort((a,b)=>{
        for(const [i,dir] of sorting){const x=value(a,columns[i]),y=value(b,columns[i]);const d=x==null? (y==null?0:1):y==null?-1:typeof x==="number"&&typeof y==="number"?x-y:String(x).localeCompare(String(y),"pt-BR",{numeric:true});if(d)return dir==="desc"?-d:d;}return 0;
      });
      for(const r of list){const tr=body.insertRow();if(details){const cell=tr.insertCell(),button=document.createElement("button");button.textContent="+";cell.append(button);let child;button.onclick=()=>{if(child){child.remove();child=null;button.textContent="+";}else{child=body.insertRow(tr.sectionRowIndex+1);const td=child.insertCell();td.colSpan=columns.length+1;td.append(details(r));button.textContent="−";}};}
        for(const c of columns){const td=tr.insertCell();const v=display(r,c);const decoder=document.createElement("textarea");decoder.innerHTML=String(v??"—");td.textContent=decoder.value;}}
    };
    if(details)head.append(document.createElement("th"));
    columns.forEach((c,i)=>{const th=document.createElement("th"),b=document.createElement("button");b.textContent=c.title;b.onclick=()=>{sorting=[[i,sorting[0]?.[0]===i&&sorting[0][1]==="asc"?"desc":"asc"]];draw();};th.append(b);head.append(th);});
    search.oninput=draw;draw();return null;
  }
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
