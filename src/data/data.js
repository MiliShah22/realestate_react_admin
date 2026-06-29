// ── ADMIN CREDENTIALS ─────────────────────────────────
export const ADMIN_CREDENTIALS = {
  email: 'admin@estatiq.in',
  password: 'Admin@123',
  name: 'Super Admin',
  role: 'Super Admin',
  avatar: 'SA',
};

// ── DASHBOARD KPI ─────────────────────────────────────
export const KPI = [
  { id:1, label:'Total Properties', value:'2,481', change:'+12%', up:true,  icon:'ti-building',       color:'si-blue',  bar:72 },
  { id:2, label:'Active Users',     value:'18,432',change:'+8%',  up:true,  icon:'ti-users',          color:'si-green', bar:60 },
  { id:3, label:'Revenue (Month)',  value:'₹48.6L',change:'+21%', up:true,  icon:'ti-currency-rupee', color:'si-gold',  bar:84 },
  { id:4, label:'Pending Reviews',  value:'143',   change:'+5',   up:false, icon:'ti-clock',          color:'si-red',   bar:28 },
  { id:5, label:'Franchises',       value:'96',    change:'+3',   up:true,  icon:'ti-building-store', color:'si-navy',  bar:45 },
  { id:6, label:'New Leads',        value:'862',   change:'+18%', up:true,  icon:'ti-user-star',      color:'si-sage',  bar:66 },
];

// ── REVENUE CHART ─────────────────────────────────────
export const REVENUE_DATA = [
  { month:'Jan', revenue:28, leads:420, properties:180 },
  { month:'Feb', revenue:32, leads:480, properties:210 },
  { month:'Mar', revenue:27, leads:390, properties:195 },
  { month:'Apr', revenue:38, leads:540, properties:240 },
  { month:'May', revenue:42, leads:610, properties:280 },
  { month:'Jun', revenue:36, leads:520, properties:260 },
  { month:'Jul', revenue:48, leads:680, properties:310 },
  { month:'Aug', revenue:52, leads:720, properties:340 },
  { month:'Sep', revenue:45, leads:630, properties:290 },
  { month:'Oct', revenue:58, leads:800, properties:380 },
  { month:'Nov', revenue:62, leads:840, properties:410 },
  { month:'Dec', revenue:48, leads:720, properties:360 },
];

export const PIE_DATA = [
  { name:'Apartments', value:48, color:'#0B1437' },
  { name:'Villas',     value:22, color:'#E8A838' },
  { name:'Plots',      value:18, color:'#8BAF9A' },
  { name:'Commercial', value:12, color:'#2563eb' },
];

// ── PROPERTIES ────────────────────────────────────────
export const PROPERTIES = [
  { id:1,  name:'Prestige Lake Ridge',    city:'Bengaluru', type:'Apartment', bhk:'3 BHK', price:'₹1.25 Cr', status:'active',   owner:'Prestige Group',     views:2412, leads:18, date:'2024-11-10', badge:'verified' },
  { id:2,  name:'DLF The Arbour',         city:'Gurugram',  type:'Villa',     bhk:'4 BHK', price:'₹2.8 Cr',  status:'active',   owner:'DLF Limited',        views:5142, leads:34, date:'2024-11-08', badge:'featured' },
  { id:3,  name:'Godrej Horizon',         city:'Mumbai',    type:'Apartment', bhk:'2 BHK', price:'₹68 L',    status:'active',   owner:'Godrej Properties',  views:1823, leads:12, date:'2024-11-05', badge:'verified' },
  { id:4,  name:'Tata Serein Phase 2',    city:'Mumbai',    type:'Apartment', bhk:'2 BHK', price:'₹95 L',    status:'pending',  owner:'Tata Housing',       views:3201, leads:22, date:'2024-11-12', badge:'' },
  { id:5,  name:'Brigade Orchards',       city:'Bengaluru', type:'Villa',     bhk:'3 BHK', price:'₹1.6 Cr',  status:'active',   owner:'Brigade Group',      views:4102, leads:28, date:'2024-11-01', badge:'featured' },
  { id:6,  name:'Sobha Dream Acres',      city:'Bengaluru', type:'Apartment', bhk:'2 BHK', price:'₹75 L',    status:'inactive', owner:'Sobha Ltd',          views:2980, leads:16, date:'2024-10-28', badge:'' },
  { id:7,  name:'Lodha Palava City',      city:'Mumbai',    type:'Apartment', bhk:'1 BHK', price:'₹52 L',    status:'pending',  owner:'Lodha Group',        views:1650, leads:9,  date:'2024-11-14', badge:'' },
  { id:8,  name:'Mahindra Happinest',     city:'Mumbai',    type:'Apartment', bhk:'1 BHK', price:'₹42 L',    status:'active',   owner:'Mahindra Lifespaces',views:1200, leads:7,  date:'2024-10-20', badge:'verified' },
  { id:9,  name:'Shapoorji Parkwest',     city:'Bengaluru', type:'Apartment', bhk:'3 BHK', price:'₹1.1 Cr',  status:'active',   owner:'Shapoorji Pallonji', views:3100, leads:21, date:'2024-11-06', badge:'verified' },
  { id:10, name:'Purva Atmosphere',       city:'Bengaluru', type:'Apartment', bhk:'2 BHK', price:'₹82 L',    status:'active',   owner:'Puravankara',        views:2600, leads:15, date:'2024-11-03', badge:'' },
  { id:11, name:'Hiranandani Gardens',    city:'Mumbai',    type:'Villa',     bhk:'4 BHK', price:'₹3.2 Cr',  status:'active',   owner:'Hiranandani Group',  views:4800, leads:40, date:'2024-10-15', badge:'featured' },
  { id:12, name:'Kolte Patil 24K Sereno', city:'Pune',      type:'Apartment', bhk:'2 BHK', price:'₹72 L',    status:'pending',  owner:'Kolte Patil',        views:1900, leads:11, date:'2024-11-11', badge:'' },
];

// ── USERS ─────────────────────────────────────────────
export const USERS = [
  { id:1,  name:'Arjun Reddy',     email:'arjun.reddy@gmail.com',  phone:'+91 98765 43210', city:'Bengaluru', role:'customer',  status:'active',   joined:'2024-01-15', saved:4, enquiries:6  },
  { id:2,  name:'Priya Sharma',    email:'priya.sharma@gmail.com', phone:'+91 91234 56789', city:'Mumbai',    role:'franchise', status:'active',   joined:'2024-01-10', saved:0, enquiries:0  },
  { id:3,  name:'Rahul Mehta',     email:'rahul.m@outlook.com',    phone:'+91 97001 11111', city:'Delhi',     role:'customer',  status:'active',   joined:'2024-02-20', saved:2, enquiries:3  },
  { id:4,  name:'Sneha Joshi',     email:'sneha.j@gmail.com',      phone:'+91 96002 22222', city:'Pune',      role:'customer',  status:'inactive', joined:'2024-03-05', saved:1, enquiries:1  },
  { id:5,  name:'Amit Srivastav',  email:'amit.sri@yahoo.com',     phone:'+91 95003 33333', city:'Bengaluru', role:'franchise', status:'active',   joined:'2024-02-12', saved:0, enquiries:0  },
  { id:6,  name:'Pooja Singh',     email:'pooja.s@gmail.com',      phone:'+91 94004 44444', city:'Mumbai',    role:'customer',  status:'active',   joined:'2024-04-08', saved:3, enquiries:4  },
  { id:7,  name:'Kiran Patel',     email:'kiran.p@gmail.com',      phone:'+91 93005 55555', city:'Ahmedabad', role:'customer',  status:'suspended',joined:'2024-05-14', saved:0, enquiries:2  },
  { id:8,  name:'Neeraj Kumar',    email:'neeraj.k@gmail.com',     phone:'+91 92006 66666', city:'Hyderabad', role:'customer',  status:'active',   joined:'2024-06-01', saved:2, enquiries:5  },
  { id:9,  name:'Divya Nair',      email:'divya.n@gmail.com',      phone:'+91 91007 77777', city:'Chennai',   role:'franchise', status:'pending',  joined:'2024-07-20', saved:0, enquiries:0  },
  { id:10, name:'Rohan Verma',     email:'rohan.v@outlook.com',    phone:'+91 90008 88888', city:'Delhi',     role:'customer',  status:'active',   joined:'2024-08-15', saved:5, enquiries:8  },
];

// ── FRANCHISES ────────────────────────────────────────
export const FRANCHISES = [
  { id:1, name:'Sharma Realty Pvt Ltd',    owner:'Priya Sharma',   city:'Mumbai',    email:'priya@sharmarealry.com',  phone:'+91 91234 56789', gstin:'27AABCS1429B1ZB', listings:62, leads:180, revenue:'₹24.8L', status:'active',   joined:'2024-01-10', commission:'4%' },
  { id:2, name:'SR Properties',            owner:'Amit Srivastav', city:'Bengaluru', email:'amit@srprop.com',         phone:'+91 95003 33333', gstin:'29AADCS2341B1ZC', listings:38, leads:120, revenue:'₹16.2L', status:'active',   joined:'2024-02-12', commission:'4%' },
  { id:3, name:'Nair Homes & Estates',     owner:'Divya Nair',     city:'Chennai',   email:'divya@nairhomes.com',     phone:'+91 91007 77777', gstin:'33AABCN3241B1ZD', listings:0,  leads:0,   revenue:'₹0',     status:'pending',  joined:'2024-07-20', commission:'4%' },
  { id:4, name:'Metro Property Hub',       owner:'Raj Malhotra',   city:'Delhi',     email:'raj@metroprop.com',       phone:'+91 98900 12345', gstin:'07AABCM4120B1ZE', listings:55, leads:210, revenue:'₹31.5L', status:'active',   joined:'2023-11-05', commission:'5%' },
  { id:5, name:'Sunshine Realtors',        owner:'Anita Jain',     city:'Pune',      email:'anita@sunshine.com',      phone:'+91 97700 98765', gstin:'27AABCS5310B1ZF', listings:29, leads:88,  revenue:'₹12.4L', status:'active',   joined:'2024-03-18', commission:'4%' },
  { id:6, name:'Prime Estates Group',      owner:'Suresh Pillai',  city:'Hyderabad', email:'suresh@primeest.com',     phone:'+91 96600 54321', gstin:'36AABCP6420B1ZG', listings:44, leads:145, revenue:'₹19.6L', status:'active',   joined:'2024-01-30', commission:'4.5%' },
];

// ── LEADS ─────────────────────────────────────────────
export const LEADS = [
  { id:1,  name:'Rahul Mehta',    email:'rahul@gmail.com',  phone:'+91 98001 11111', property:'Prestige Lake Ridge',    city:'Bengaluru', budget:'₹1.2Cr', status:'new',       date:'2024-11-14', agent:'Priya Sharma',   source:'Search' },
  { id:2,  name:'Sneha Joshi',    email:'sneha@gmail.com',  phone:'+91 99002 22222', property:'DLF The Arbour',          city:'Gurugram',  budget:'₹2.8Cr', status:'contacted', date:'2024-11-14', agent:'Rajesh Nair',    source:'Direct' },
  { id:3,  name:'Amit Roy',       email:'amit@gmail.com',   phone:'+91 97003 33333', property:'Sobha Dream Acres',       city:'Bengaluru', budget:'₹75L',   status:'converted', date:'2024-11-13', agent:'Priya Sharma',   source:'Referral' },
  { id:4,  name:'Pooja Singh',    email:'pooja@gmail.com',  phone:'+91 96004 44444', property:'Tata Serein Phase 2',     city:'Mumbai',    budget:'₹95L',   status:'follow-up', date:'2024-11-13', agent:'Ananya Patel',   source:'Search' },
  { id:5,  name:'Kiran Patel',    email:'kiran@gmail.com',  phone:'+91 95005 55555', property:'Brigade Orchards',        city:'Bengaluru', budget:'₹1.6Cr', status:'lost',      date:'2024-11-12', agent:'Vikram Singh',   source:'Ad' },
  { id:6,  name:'Neeraj Kumar',   email:'neeraj@gmail.com', phone:'+91 94006 66666', property:'Lodha Palava City',       city:'Mumbai',    budget:'₹52L',   status:'new',       date:'2024-11-12', agent:'Rajesh Nair',    source:'Search' },
  { id:7,  name:'Divya Pillai',   email:'divya@gmail.com',  phone:'+91 93007 77777', property:'Godrej Horizon',          city:'Mumbai',    budget:'₹68L',   status:'contacted', date:'2024-11-11', agent:'Priya Sharma',   source:'Direct' },
  { id:8,  name:'Suresh Kumar',   email:'suresh@gmail.com', phone:'+91 92008 88888', property:'Hiranandani Gardens',     city:'Mumbai',    budget:'₹3.2Cr', status:'follow-up', date:'2024-11-11', agent:'Vikram Singh',   source:'Referral' },
];

// ── RECENT ACTIVITY ───────────────────────────────────
export const ACTIVITIES = [
  { id:1,  type:'property', icon:'ti-building',      color:'si-blue',  text:'New property listed: Prestige Lake Ridge',       time:'2 min ago',   status:'pending' },
  { id:2,  type:'user',     icon:'ti-user-plus',     color:'si-green', text:'New customer registered: Rohan Verma',           time:'15 min ago',  status:'active' },
  { id:3,  type:'lead',     icon:'ti-user-star',     color:'si-gold',  text:'New lead: Rahul Mehta → DLF The Arbour',         time:'28 min ago',  status:'new' },
  { id:4,  type:'payment',  icon:'ti-currency-rupee',color:'si-green', text:'Commission received: ₹46,800 from Sharma Realty',time:'1 hr ago',    status:'completed' },
  { id:5,  type:'property', icon:'ti-building',      color:'si-blue',  text:'Property approved: Lodha Palava City',           time:'2 hrs ago',   status:'active' },
  { id:6,  type:'franchise',icon:'ti-building-store',color:'si-navy',  text:'Franchise onboarded: Nair Homes & Estates',     time:'3 hrs ago',   status:'pending' },
  { id:7,  type:'alert',    icon:'ti-alert-circle',  color:'si-red',   text:'Property flagged for review: Kolte Patil 24K',   time:'4 hrs ago',   status:'flagged' },
  { id:8,  type:'payment',  icon:'ti-currency-rupee',color:'si-green', text:'Revenue milestone: ₹50L monthly target hit',    time:'6 hrs ago',   status:'completed' },
];

// ── NOTIFICATIONS ─────────────────────────────────────
export const NOTIFICATIONS = [
  { id:1, icon:'ti-user-plus',      bg:'si-green', title:'New franchise application',   sub:'Divya Nair – Chennai',      time:'5m',  unread:true },
  { id:2, icon:'ti-building',       bg:'si-blue',  title:'3 properties pending review', sub:'Requires your approval',   time:'12m', unread:true },
  { id:3, icon:'ti-alert-circle',   bg:'si-red',   title:'Property flagged',            sub:'Kolte Patil 24K Sereno',    time:'1h',  unread:true },
  { id:4, icon:'ti-currency-rupee', bg:'si-gold',  title:'Commission payment received', sub:'₹46,800 from Sharma Realty',time:'2h',  unread:false },
  { id:5, icon:'ti-user-star',      bg:'si-navy',  title:'High-priority lead',          sub:'₹3.2Cr — Hiranandani',     time:'3h',  unread:false },
];

// ── REVIEWS ───────────────────────────────────────────
export const REVIEWS = [
  { id:1, property:'Prestige Lake Ridge', user:'Arjun Reddy',  rating:5, text:'Excellent property with top-notch amenities. Loved the location.', date:'2024-11-10', status:'approved' },
  { id:2, property:'DLF The Arbour',      user:'Pooja Singh',  rating:4, text:'Very spacious and well connected. Minor issues with parking.', date:'2024-11-08', status:'approved' },
  { id:3, property:'Sobha Dream Acres',   user:'Kiran Patel',  rating:2, text:'Builder delays and poor communication. Would not recommend.', date:'2024-11-12', status:'pending' },
  { id:4, property:'Godrej Horizon',      user:'Neeraj Kumar', rating:5, text:'Perfect 2 BHK in Chembur. Great connectivity and clean area.', date:'2024-11-11', status:'pending' },
  { id:5, property:'Tata Serein Phase 2', user:'Sneha Joshi',  rating:3, text:'Average. Possession delayed by 6 months. Infrastructure ok.', date:'2024-11-09', status:'rejected' },
];

// ── REPORTS ───────────────────────────────────────────
export const MONTHLY_REPORTS = [
  { month:'November 2024', revenue:'₹48.6L', properties:156, leads:862, users:1240, franchises:4, conversion:'12.4%' },
  { month:'October 2024',  revenue:'₹58.2L', properties:180, leads:800, users:1100, franchises:2, conversion:'11.8%' },
  { month:'September 2024',revenue:'₹45.1L', properties:140, leads:630, users:980,  franchises:3, conversion:'10.9%' },
  { month:'August 2024',   revenue:'₹52.4L', properties:165, leads:720, users:1050, franchises:5, conversion:'13.2%' },
  { month:'July 2024',     revenue:'₹48.0L', properties:148, leads:680, users:920,  franchises:2, conversion:'11.5%' },
  { month:'June 2024',     revenue:'₹36.8L', properties:122, leads:520, users:840,  franchises:1, conversion:'10.2%' },
];
