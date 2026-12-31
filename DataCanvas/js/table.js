'use strict';

function renderTable(data, offset, limit) {
  const table = get('table');
  const head = element('thead');
  const top = element('tr');
  for (const title of ['#', ...data.headers]) {
    const cell = element('th', title);
    cell.scope = 'col';
    top.append(cell);
  }
  head.append(top);
  const body = element('tbody');
  data.rows.slice(offset, offset + limit).forEach((values, index) => {
    const row = element('tr');
    const number = element('th', format(offset + index + 1));
    number.scope = 'row';
    row.append(number);
    for (const value of values) {
      const cell = element('td');
      if (value) cell.textContent = value;
      else cell.append(element('span', 'Missing', 'missing'));
      row.append(cell);
    }
    body.append(row);
  });
  table.replaceChildren(head, body);
  table.parentElement.scrollTop = 0;
}

function searchControls(data, onChange) {
  const table = get('table');
  const scroll = table.parentElement;
  const controls = element('div', undefined, 'table-search');
  const input = element('input');
  input.type = 'search';
  input.placeholder = 'Search records…';
  input.setAttribute('aria-label', 'Search dataset records');
  input.autocomplete = 'off';
  const status = element('p', '', 'search-status');
  status.setAttribute('role', 'status');
  controls.append(input, status);
  scroll.parentElement.insertBefore(controls, scroll);
  input.oninput = () => onChange(input.value, status);
  return status;
}

function searchPreview(data) {
  const status = searchControls(data, (query, label) => {
    const rows = filterRows({ rows: data.rows, query });
    renderTable({ ...data, rows }, 0, 5);
    label.textContent = query.trim()
      ? format(rows.length) + ' matching records'
      : 'Showing first 5 of ' + format(data.rows.length) + ' records';
  });
  status.textContent = 'Showing first 5 of ' + format(data.rows.length) + ' records';
  renderTable(data, 0, 5);
}

function paginate(data) {
  let page = 1;
  let rows = data.rows;
  const limit = 20;
  const lastPage = () => Math.max(1, Math.ceil(rows.length / limit));
  function draw() {
    const last = lastPage();
    page = Math.min(page, last);
    renderTable({ ...data, rows }, (page - 1) * limit, limit);
    get('page').textContent = rows.length
      ? 'Page ' + page + ' of ' + last + ' · ' + format(rows.length) + ' records'
      : 'No matching records';
    get('prev').disabled = page === 1 || !rows.length;
    get('next').disabled = page === last || !rows.length;
  }
  searchControls(data, (query, status) => {
    rows = filterRows({ rows: data.rows, query });
    page = 1;
    status.textContent = query.trim()
      ? format(rows.length) + ' matching records'
      : format(rows.length) + ' records';
    draw();
  });
  get('prev').onclick = () => { if (page > 1) page--; draw(); };
  get('next').onclick = () => { if (page < lastPage()) page++; draw(); };
  draw();
}
