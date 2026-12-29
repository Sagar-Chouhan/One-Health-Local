(() => {
  const plans = {
    mohfw: {
      role: 'Review community health reports and referrals from primary health centres.',
      goal: 'Help district teams identify related reports and follow up on pending referrals.',
      project: 'Nilgiris referral review',
      action: 'Match volunteer reports with clinic updates and flag referrals still awaiting a response.'
    },
    municipal: {
      role: 'Coordinate ward inspections, sanitation teams and waste collection.',
      goal: 'Resolve recurring sanitation complaints near markets and residential areas.',
      project: 'Hyderabad market inspections',
      action: 'Group complaints by ward, assign an inspector and record when each site is cleared.'
    },
    fssai: {
      role: 'Review food safety complaints and inspection findings from local teams.',
      goal: 'Make repeat issues visible across food outlets and markets.',
      project: 'Food outlet follow-up',
      action: 'Link repeat complaints to inspection records and schedule a review of unresolved findings.'
    },
    dahd: {
      role: 'Coordinate veterinary field visits and review livestock and poultry reports.',
      goal: 'Give each animal health alert a clear owner and a recorded outcome.',
      project: 'Sangareddy poultry alerts',
      action: 'Route volunteer reports to veterinary officers and share visit updates with district supervisors.'
    },
    icar: {
      role: 'Compare animal health reports and field observations across districts.',
      goal: 'Help veterinary teams identify gaps in farm reporting.',
      project: 'Dairy reporting review',
      action: 'Compare monthly coverage in Medak and Erode and list villages missing recent field reports.'
    },
    forest: {
      role: 'Collect wildlife observations and coordinate reports from forest ranges.',
      goal: 'Keep forest officers and nearby health centres informed about the same events.',
      project: 'Forest fringe reporting',
      action: 'Link ranger observations in the Nilgiris to nearby village reports for joint review.'
    },
    imd: {
      role: 'Share district weather observations and forecasts with field teams.',
      goal: 'Help supervisors plan visits around local weather conditions.',
      project: 'Monsoon visit planning',
      action: 'Show rainfall alerts alongside scheduled field visits so teams can update their routes.'
    },
    pcb: {
      role: 'Review water and air quality reports from monitoring stations.',
      goal: 'Help local authorities prioritise environmental complaints for inspection.',
      project: 'Water quality follow-up',
      action: 'Group water complaints by locality and show the latest inspection status to municipal teams.'
    }
  };
  const profiles = {
    public_health: ['human', 'Coordinate clinic referrals and community reports.', 'Ensure every referral receives a follow-up.'],
    animal_husbandry: ['animal', 'Coordinate animal health visits and review farm reports.', 'Identify gaps in veterinary coverage.'],
    forest_wildlife: ['env', 'Connect forest teams with nearby communities.', 'Share wildlife alerts across forest and village boundaries.'],
    environment: ['env', 'Review weather and environmental monitoring reports.', 'Help field teams prioritise inspections and plan safe visits.'],
    rural: ['human', 'Coordinate village volunteers and block development officers.', 'Reach villages with gaps in reporting and follow-up.'],
    urban: ['human', 'Coordinate municipal sanitation and food safety inspections.', 'Resolve recurring complaints across wards.']
  };
  const filters = document.getElementById('sectors');
  const grid = document.getElementById('departments');
  function selectSector(key) {
    for (const button of filters.children) button.setAttribute('aria-pressed', button.value === key);
    const departments = OH_COHV.DEPTS.filter(d => !key || profiles[d.id][0] === key);
    document.getElementById('result').textContent = departments.length + ' departments · Illustrative roles and projects for this demo';
    grid.innerHTML = departments.map(d => {
      const [pillar, role, goal] = profiles[d.id];
      const sector = OH.pillar(pillar);
      const units = OH.MINISTRIES.filter(unit => OH_COHV.DEPT_MAP[unit.id] === d.id);
      const projects = units.map(unit => {
        const plan = plans[unit.id];
        return `<details>
          <summary>${unit.en}</summary>
          <span lang="hi">${unit.hi}</span>
          <h4>Role</h4><p>${plan.role}</p>
          <h4>Objective</h4><p>${plan.goal}</p>
          <h4>${plan.project}</h4><p>${plan.action}</p>
        </details>`;
      }).join('');
      return `<article class="${pillar}">
        <header><svg class="i" aria-hidden="true"><use href="#i-${sector.ico}"/></svg><h3>${d.name}</h3></header>
        <div class="brief">
          <small>${sector.en}</small>
          <h4>Role</h4><p>${role}</p>
          <h4>Objective</h4><p>${goal}</p>
        </div>
        <div class="project">${projects ? '<small>SUB-DEPARTMENTS &amp; INITIATIVES</small>' + projects :
          '<small>INITIATIVE</small><h4>Village coverage review</h4><p>Block officers review missed village visits each week and assign follow-ups to volunteers.</p>'}</div>
      </article>`;
    }).join('');
  }
  for (const sector of [{key: '', en: 'All sectors'}, ...OH.PILLARS]) {
    const button = document.createElement('button');
    button.value = sector.key;
    button.textContent = sector.en;
    button.className = sector.key;
    button.onclick = () => selectSector(sector.key);
    filters.append(button);
  }
  selectSector('');
})();
