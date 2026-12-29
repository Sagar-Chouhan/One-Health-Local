(() => {
  const byId = id => document.getElementById(id);
  const audit = byId('main').dataset.view === 'audit';
  const people = {
    mohfw: ['Meera Rao', 'Health supervisor'],
    dahd: ['Aman Das', 'Veterinary officer'],
    forest: ['Tara Nair', 'Forest officer'],
    imd: ['Ravi Sen', 'Weather analyst'],
    municipal: ['Divya Roy', 'Municipal officer'],
    icar: ['Kabir Shah', 'Research officer'],
    fssai: ['Anita Verma', 'Food safety officer'],
    pcb: ['Vivek Jain', 'Environmental analyst']
  };
  const events = [
    ['10:27','mohfw','VISIT-26-0143','Status','Submitted','Under Review'],
    ['10:20','dahd','REF-26-0067','Follow-up','Pending','Completed'],
    ['10:16','forest','OBS-26-0081','District','Medak','Sangareddy'],
    ['10:12','dahd'],
    ['10:08','mohfw'],
    ['10:04','pcb','WQ-26-0192','Review','Pending','Verified'],
    ['09:58','forest'],
    ['09:51','imd','WX-26-0032','Rainfall','12 mm','14 mm'],
    ['09:43','municipal','INS-26-0048','Sites visited','5','6'],
    ['09:40','pcb'],
    ['09:33','icar'],
    ['09:27','imd'],
    ['09:21','fssai'],
    ['09:15','municipal']
  ];
  const rows = audit ? events.map(([time, dept, record, field, before, after]) => {
    const [name, role] = people[dept];
    return {dept, kind: record ? 'Data edit' : 'Login', tone: record ? 'edit' : 'live',
      cells: [[time], [name, role], [OH.ministry(dept).en], null,
        record ? [record, field + ' · ' + before + ' → ' + after] : ['Signed in successfully']]};
  }) : OH.SOURCES.map(source => {
    const slug = source.code.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return {dept: source.m, kind: OH.STATUS[source.st], tone: source.st,
      cells: [[OH.ministry(source.m).en], [source.code, 'GET /demo/api/' + source.m + '/' + slug],
        [source.role], [source.at, source.freq], null]};
  });
  const department = byId('department'), kind = byId('kind'), form = byId('filters');
  const search = form.querySelector('input');
  const departments = new Set(rows.map(row => row.dept));
  departments.forEach(id => department.add(new Option(OH.ministry(id).en, id)));
  const kinds = [...new Set(rows.map(row => row.kind))];
  kinds.forEach(value => kind.add(new Option(value, value)));
  const columns = audit ? ['Time (IST)', 'User', 'Department', 'Activity', 'Record and change']
    : ['Department', 'Source and sample API', 'Data received', 'Last sync (IST)', 'Status'];
  function append(parent, tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  }
  columns.forEach(title => append(byId('columns'), 'th', title));
  function render() {
    const query = search.value.trim().toLowerCase();
    const body = byId('records');
    body.replaceChildren();
    for (const row of rows) {
      if (department.value && row.dept !== department.value) continue;
      if (kind.value && row.kind !== kind.value) continue;
      if (![row.kind, row.dept, ...row.cells.flat()].join(' ').toLowerCase().includes(query)) continue;
      const tr = body.insertRow();
      row.cells.forEach((cell, index) => {
        const td = tr.insertCell();
        if (!cell) {
          append(td, 'span', row.kind).className = 'badge-' + row.tone;
          return;
        }
        append(td, index === 1 ? 'b' : 'span', cell[0]);
        if (cell[1]) append(td, !audit && index === 1 ? 'code' : 'small', cell[1]);
      });
    }
    byId('count').textContent = body.rows.length ? 'Showing ' + body.rows.length + ' of ' + rows.length + ' records' : 'No matching records. Try another filter.';
  }
  form.addEventListener('input', render);
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('reset', () => setTimeout(render, 0));
  render();
})();
