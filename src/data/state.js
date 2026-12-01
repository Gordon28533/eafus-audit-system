// App settings and the shared state every page reads and updates.

const SYSTEM_VERSION = '{{VERSION}}'; // filled in from package.json by the build
function localIsoDate(d) { const z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
const TODAY_STR = localIsoDate(new Date());
const STORAGE_KEY = 'audit_findings_unified_clean_v2_4_1'; // kept the same so existing saved data carries over
const CENTRES = ['Kumasi', 'Tema', 'Takoradi', 'Head Office'];

let findings = [];
let mapRecords = [];
let mlRecords = [];
let centreMetrics = {};
let activeCategoryFilter = null;
let activeRagInspectionColor = null;
let activeSelfServiceCategory = null;
let activeCentreReportTab = 'Kumasi';
let activeSelectedMlRef = null;

const activeMetricByCentre = { 'Kumasi': '5-obs', 'Tema': '5-obs', 'Takoradi': '5-obs', 'Head Office': '5-obs' };
const active5CByCentre = { 'Kumasi': 'all', 'Tema': 'all', 'Takoradi': 'all', 'Head Office': 'all' };
