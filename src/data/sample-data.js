// Sample findings, action plans, letters and centre metrics (used on first run and by 'Reset Sample Data').

// DEFAULT DATASET WITH COMPREHENSIVE METRICS 1 to 5
const defaultDataset = [
  {
    id:'AF-001',entered:'2026-09-02',centre:'Kumasi',engagement:'Warehouse Safety Audit',dept:'Inventory Control',
    intro:'Comprehensive evaluation of the Kumasi logistics center health and safety compliance following regional takeover in FY 2026.',
    scope:'Operational review covers Central Warehouse (Yards A & B), Stores Dispatch, and Fleet Transit Depot.',
    objectives:'1. Verify physical safety infrastructure alignment with Act 328.\n2. Evaluate hazard readiness and suppression deployment.',
    methodology:'100% physical audit of emergency firefighting installations across all warehouse aisles.',
    title:'Absence of fire extinguishers in storage aisles',risk:'High',identified:'2026-09-02',due:'2026-09-15',progress:25,
    criteria:'Factories, Offices & Shops Act 1970 (Act 328) & Corporate HSE Code Sec 4.2 requiring certified fire suppressors every 15 meters.',
    condition:'<p>Walkthrough inspection revealed zero fire suppression cylinders deployed along active logistics storage aisles.</p><table style="width:100%; border-collapse:collapse; border:1px solid #cbd5e1;"><thead><tr style="background:#f8fafc;"><th>Aisle Location</th><th>Required Cylinders</th><th>Observed Count</th><th>Deficit</th></tr></thead><tbody><tr><td>Aisle 1 (North)</td><td>6</td><td>0</td><td style="background:#fef2f2; color:#dc2626; font-weight:bold;">6 (Critical)</td></tr><tr><td>Aisle 3 (East)</td><td>8</td><td>0</td><td style="background:#fef2f2; color:#dc2626; font-weight:bold;">8 (Critical)</td></tr></tbody></table>',
    cause:'Delays in vendor service contract renewal and absence of backup units.',
    consequence:'Extreme fire hazard, potential loss of stock valued at GHS 4.2M, and risk of regulatory seal-off.',
    notes:'Awaiting vendor deployment of replacement units; temporary water buckets placed.'
  },
  {
    id:'AF-002',entered:'2026-09-02',centre:'Kumasi',engagement:'Stores Management Audit',dept:'Stores',
    intro:'Review of Kumasi storage operations to evaluate custody over heavy parts and live inventory tracking integrity.',
    scope:'Encompasses parts dispatch registers, bin card logging racks, and storage shelves in Yard A.',
    objectives:'1. Test completeness of stock card reconciliations.\n2. Prevent pilferage and stockout risks.',
    methodology:'Sampled 120 stock bin cards across fast-moving automotive parts categories (60% coverage rate).',
    title:'Incomplete stock bin cards and location tags',risk:'Medium',identified:'2026-09-02',due:'2026-09-30',progress:60,
    criteria:'Standard Stores Management Procedure Manual (SOP-STR-008) mandating live bin card logging for all item movements.',
    condition:'Approximately 35% of high-value parts inspected lacked visual bin cards, and existing card balances did not reconcile with systems.',
    cause:'Lack of supervisory enforcement of warehouse SOPs and reliance on manual staff memory.',
    consequence:'Stock count discrepancies, extended order turnaround times, and heightened risk of pilferage.',
    notes:'Physical stock count scheduled for month end; fast-moving spare items tagged.'
  },
  {
    id:'AF-003',entered:'2026-09-03',centre:'Tema',engagement:'Finance Audit',dept:'Finance',
    intro:'Internal Audit review of cash controls and disbursement accountability at Tema Port Takeover Centre.',
    scope:'Covering petty cash floats, advances register, and cashier ledgers for FY 2026 Q1-Q3.',
    objectives:'1. Review petty-cash retirement cycles.\n2. Ensure mandatory receipt substantiation under FAR regulations.',
    methodology:'100% audit of all unretired petty cash disbursements outstanding over 30 days.',
    title:'Delayed petty-cash retirement & missing receipts',risk:'Medium',identified:'2026-09-03',due:'2026-10-15',progress:40,
    criteria:'Financial Administration Regulations (FAR) & Corporate Cash Policy Sec 3.1 (max 48-hour advance retirement).',
    condition:'Outstanding petty cash advances totaling GHS 45,000 were found unretired for over 30 days without valid transaction receipts.',
    cause:'Absence of automated tracking alerts and failure to enforce payroll deduction clauses on late accounts.',
    consequence:'Financial misstatement, potential cash leakage, and unrecorded operational expenses.',
    notes:'Draft reimbursement cut-off policy circulated to executive management.'
  },
  {
    id:'AF-004',entered:'2026-08-20',centre:'Head Office',engagement:'IT General Controls',dept:'Information Technology',
    intro:'Corporate Internal Audit review of enterprise identity management and access control systems at Accra Headquarters.',
    scope:'Covering Head Office Active Directory Data Center, HR exit notices, and user credential databases.',
    objectives:'1. Test access revocation compliance.\n2. Validate credential security against unauthorized access.',
    methodology:'Full reconciliation of HR staff leavers against active Active Directory accounts over the past 90 days.',
    title:'Inactive user accounts not disabled post-exit',risk:'High',identified:'2026-08-20',due:'2026-09-10',progress:10,
    criteria:'ISO/IEC 27001 Access Control Policy (A.9.2.6) requiring immediate revocation of access rights upon exit.',
    condition:'User access registers show three accounts belonging to staff members who exited the firm over 60 days ago remained fully active.',
    cause:'Lack of formal integration between HR exit notices and IT Active Directory user provisioning.',
    consequence:'Unauthorized system access, potential data exfiltration, and breach of customer confidentiality.',
    notes:'HR and IT exit protocol integration in progress; script being configured.'
  },
  {
    id:'AF-005',entered:'2026-08-15',centre:'Takoradi',engagement:'Health & Safety Audit',dept:'Administration',
    intro:'Safety evaluation of Takoradi oilfield staging center infrastructure and emergency evacuation paths.',
    scope:'Covering Main Terminal, Facilities Management, and Equipment Yards 1 through 3.',
    objectives:'1. Verify emergency exit readiness.\n2. Assess evacuation corridor clearance and signage.',
    methodology:'100% physical audit of all emergency stairwells, yard exits, and muster areas.',
    title:'Emergency exit route blocked by empty pallets',risk:'Low',identified:'2026-08-15',due:'2026-09-01',progress:100,
    criteria:'National Fire Safety Code & Emergency Response Framework Sec 2.5 (unobstructed exit corridors).',
    condition:'Wooden shipping pallets were stacked directly in front of the emergency stairwell exit in block B.',
    cause:'Irregular floor housekeeping walkthroughs and improper yard stacking practices.',
    consequence:'Trapping of personnel during emergency evacuations, increasing injury liabilities.',
    notes:'Pallets removed and exit marked. Verified by HSE officer on site.'
  },
  {
    id:'AF-006',entered:'2026-09-05',centre:'Tema',engagement:'Procurement Audit',dept:'Procurement',
    intro:'Assessment of procurement compliance, sole-sourcing justifications, and tender thresholds at Tema Port.',
    scope:'Review of procurement contracts and supplier awards executed between January and August 2026.',
    objectives:'1. Verify statutory compliance with the Public Procurement Act.\n2. Test competitive bidding transparency.',
    methodology:'Audit sampling of 45% of high-value sole-sourced procurement contracts awarded in FY 2026.',
    title:'Sole sourcing without proper tender justification',risk:'High',identified:'2026-09-05',due:'2026-09-25',progress:50,
    criteria:'Public Procurement Act 2003 (Act 663) Sec 40 & Internal Procurement Limits Threshold.',
    condition:'Emergency generator spare parts contract worth GHS 180,000 awarded via direct sole-source without PPA Board approval.',
    cause:'Inadequate forward procurement planning and urgent operational demands.',
    consequence:'Inflated procurement costs, loss of competitive pricing advantage, and regulatory sanctions.',
    notes:'PPA post-procurement approval document requested from the tender committee.'
  }
];

// DEFAULT MANAGEMENT ACTION PLAN DATASET
const defaultMapDataset = [
  {
    ref: '1',
    recommendation: 'While implementing the new enterprise resource planning system, FIN should ensure that (a) segregation of duties are effectively designed and documented, and (b) user acceptance testing results of new payroll module are documented and maintained by the payroll unit.',
    priority: 'Medium',
    accepted: 'Y',
    comments: 'This recommendation will be considered during the implementation of the new ERP, for all processes and modules, including payroll.',
    actions: 'Segregation of duties review and acceptance testing results will be documented',
    office: 'FIN',
    target: '2025-01-01'
  }
];

// DEFAULT MANAGEMENT LETTER DATASET
const defaultMlDataset = [
  {
    ref: 'ML-2026-01',
    date: '2026-09-15',
    addressee: 'Board Audit Committee & Chief Executive Officer',
    subject: 'Consolidated Management Letter on Critical Internal Control Deficiencies Across Takeover Centres',
    summary: 'We have completed our comprehensive review across Kumasi, Tema, Takoradi, and Head Office. This consolidated management letter highlights critical internal control gaps identified during our engagements, specifically focusing on warehouse safety, cash disbursement accountability, and IT identity governance.',
    status: 'Issued',
    findingIds: ['AF-001', 'AF-003', 'AF-004']
  }
];

// DEFAULT CENTRE-WIDE OVERVIEW METRICS
const defaultCentreMetrics = {
  'Kumasi': {
    intros: [
      { id: 'ki-1', title: 'Executive Mandate & Background', content: 'This Internal Audit Report reviews the operational takeover and control framework of the Kumasi Takeover Centre for FY 2026. Kumasi manages inland logistics, central parts warehousing, and regional distribution across the middle belt.' }
    ],
    scopes: [
      { id: 'ks-1', title: 'Operational Warehouses & Yards', content: 'Operational scope spans Kumasi Central Warehouse (Yards A & B), Stores Dispatch, and Fleet Transit Depot.' }
    ],
    objectives: [
      { id: 'ko-1', title: 'Workplace Safety Adherence', content: 'Verify physical safety infrastructure alignment with the Factories, Offices & Shops Act 1970.' },
      { id: 'ko-2', title: 'Perpetual Inventory Tracking', content: 'Evaluate live update rates and completeness of stock bin cards at logistics storage yards.' }
    ],
    methodologies: [
      { id: 'km-1', title: 'Physical Inspection Sampling', content: 'Tested 100% of physical safety installations and fire extinguishers deployed across all warehouse aisles.' }
    ]
  },
  'Tema': {
    intros: [
      { id: 'ti-1', title: 'Port Operations Mandate', content: 'Internal Audit review focusing on the Tema Port Takeover Centre operations, including bonded logistics clearance, customs tariff alignment, and procurement contract compliance.' }
    ],
    scopes: [
      { id: 'ts-1', title: 'Port Gateway & Bonded Depots', content: 'Covering Tema Port Gateway Operations, Procurement & Sourcing Office, Marine Spares Depots, and Cashier Accounts for FY 2026 Q1-Q3.' }
    ],
    objectives: [
      { id: 'to-1', title: 'Procurement Regulatory Adherence', content: 'Review sole-sourcing and tender compliance with the Public Procurement Act (Act 663).' }
    ],
    methodologies: [
      { id: 'tm-1', title: 'Procurement Sampling Ratio', content: 'Audit sampling of 45% of high-value sole-sourced procurement contracts awarded in FY 2026.' }
    ]
  },
  'Takoradi': {
    intros: [
      { id: 'tki-1', title: 'Western Corridor Staging Mandate', content: 'Internal Audit Report for the Takoradi Takeover Centre, serving the Western coastal corridor with focus on oilfield equipment staging, yard safety, and emergency response infrastructure.' }
    ],
    scopes: [
      { id: 'tks-1', title: 'Main Terminal & Yards', content: 'Encompasses Takoradi Main Staging Terminal, Emergency Exits & Facilities Management, and Equipment Yards 1 through 3.' }
    ],
    objectives: [
      { id: 'tko-1', title: 'Emergency Egress Compliance', content: 'Inspect emergency evacuation corridors and fire safety code compliance across all yard blocks.' }
    ],
    methodologies: [
      { id: 'tkm-1', title: 'Evacuation Walkthroughs', content: '100% physical audit of all emergency exits, gate passes, and safety muster checkpoints.' }
    ]
  },
  'Head Office': {
    intros: [
      { id: 'hoi-1', title: 'Corporate Governance Mandate', content: 'Comprehensive Internal Audit assessment of corporate Head Office operations (Accra), covering enterprise IT General Controls, central treasury, governance, and HR personnel lifecycle administration.' }
    ],
    scopes: [
      { id: 'hos-1', title: 'Executive & IT Operations', content: 'Covering Head Office Executive Secretariat, Information Technology Data Center, Central Human Resources, and Corporate Financial Reporting systems.' }
    ],
    objectives: [
      { id: 'hoo-1', title: 'IT Identity Governance', content: 'Test Active Directory user lifecycle management and enforce immediate revocation of exit accounts.' }
    ],
    methodologies: [
      { id: 'hom-1', title: 'User Account Reconciliation', content: 'Full reconciliation of HR staff leavers against active Active Directory accounts over the past 90 days.' }
    ]
  }
};
