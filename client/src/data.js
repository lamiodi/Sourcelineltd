
// The CEO / Principal Surveyor. Single source of truth for his public profile:
// keep his name and registration number here rather than typed into pages.
//
// SURCON number checked 2026-11-29 on the public register (accountsurcon.ng):
// "FAJIMI SURAJU ADEBAYO", Reg. No. 4094, File No. 6234, status Active. The
// number previously shown on this site (5073) belongs to a different surveyor.
export const principal = {
  name: 'Fajimi Adebayo Suraj',
  givenName: 'Adebayo Suraj',
  familyName: 'Fajimi',
  displayName: 'Surv. Fajimi Adebayo Suraj, mnis',
  postNominals: 'mnis',
  jobTitle: 'CEO & Principal Surveyor',
  url: '/fajimi-adebayo-suraj',
  surconNumber: '4094',
  appsn: {
    membership: 'Full Member',
    profileUrl: 'https://member.appsnlagos.com/full-member/fajimihardeybayour',
  },
  summary:
    'Fajimi Adebayo Suraj is a Nigerian land surveyor and the CEO and Principal Surveyor of ' +
    'Sourceline Limited, a SURCON-registered land surveying and geoinformatics firm in Sangotedo, Lagos.',
  portrait: '/images/ceo/fajimi-adebayo-suraj-portrait.jpg',
  headshot: '/images/ceo/fajimi-adebayo-suraj-headshot.jpg',
  expertise: [
    { title: 'Boundary & cadastral surveys', path: '/services/land-surveying', blurb: 'Property lines fixed with GNSS and total station precision, sealed on a registered survey plan.' },
    { title: 'Estate layouts & setting out', path: '/services/engineering-survey', blurb: 'Plot demarcation, road alignment and beacons for residential estates, from master plan to title.' },
    { title: 'Topographic surveys', path: '/services/topographic-surveys', blurb: 'Contours, spot levels and terrain models that inform drainage, earthworks and building approval.' },
    { title: 'Engineering surveys', path: '/services/engineering-surveys', blurb: 'Site control, setting out and as-built verification for roads, bridges and building projects.' },
    { title: 'GIS & digital mapping', path: '/services/digital-mapping', blurb: 'Spatial data turned into maps and GIS-ready datasets for planners, developers and utilities.' },
    { title: 'Route surveys', path: '/services/route-surveys', blurb: 'Alignment, profile and right-of-way surveys for roads, pipelines and transmission corridors.' },
  ],
};

export const services = [
  {
    id: 1,
    title: "Boundary Surveys",
    description: "Accurate determination of property lines and corners using high-precision GNSS and total station equipment, essential for land purchase, title registration, and dispute resolution.",
    icon: "Ruler",
    slug: "boundary-surveys",
    image: "/images/20260204_120452.jpg.jpeg",
    details: "A boundary survey is the foundation of land ownership security. At Sourceline Limited, we combine decades of field expertise with cutting-edge geospatial technology to deliver survey plans that are legally binding and SURCON-compliant.\n\n### What We Deliver\n- Survey plan showing all boundary points with precise coordinates\n- Beacon placement and re-establishment at each property corner\n- Comprehensive field notes and computation sheets\n- Digital copies in PDF and CAD format for architects and engineers\n\n### When You Need a Boundary Survey\n1. Before purchasing or selling land — to verify exact dimensions\n2. When applying for a Certificate of Occupancy (C of O) or Governor's Consent\n3. To resolve encroachment or boundary disputes with neighbours\n4. For subdivision of family or inherited land\n5. When obtaining building plan approval from local authorities\n\n### Our Process\n1. Document review — we examine existing title documents, survey plans, and coordinates\n2. Field reconnaissance — our team inspects the site, existing beacons, and physical features\n3. Instrument observation — high-precision Total Station and RTK GNSS measurements\n4. Computation and plan production — accurate plotting against cadastral records\n5. Quality assurance — senior surveyor verification before final delivery\n\n### Equipment & Standards\nWe operate with millimetre-level accuracy using Leica and Trimble RTK GNSS receivers and electronic total stations. All plans are prepared in accordance with the Surveyors Council of Nigeria (SURCON) regulations and are admissible in court proceedings."
  },
  {
    id: 2,
    title: "Topographic Surveys",
    description: "Comprehensive 3D mapping of existing terrain, elevations, and site features: the critical first step for any construction, drainage design, or land development project.",
    icon: "Map",
    slug: "topographic-surveys",
    image: "/images/20250515_135535.jpg.jpeg",
    details: "A topographic survey captures the natural and man-made features of your site in three dimensions. Architects, engineers, and planners rely on this data to design with confidence.\n\n### What We Map\n- Ground elevations, contour lines, and slope gradients\n- Existing structures, fences, walls, and driveways\n- Trees, rock outcrops, streams, and drainage channels\n- Visible utilities — manholes, poles, overhead lines, and culverts\n- Access roads and neighbouring developments\n\n### Why It Matters\n1. Flood prevention — identifying natural water flow allows engineers to design proper drainage and set the correct Finished Floor Level (FFL)\n2. Accurate earthworks estimation — knowing the volume of cut and fill prevents budget overruns\n3. Foundation design — structural engineers need terrain data to specify the right foundation type\n4. Regulatory compliance — most municipal planning authorities require a topographic plan for building approval\n\n### Deliverables\n- Contour plan at 0.5m or 1.0m intervals (depending on project requirements)\n- Digital Terrain Model (DTM) for 3D visualisation\n- Spot heights and cross-sections where required\n- Exportable data in DWG, DXF, and PDF formats\n\n### Our Advantage\nWith total station accuracy of ±2mm and GNSS precision to centimetre level, our topographic data meets international standards. We deliver within 3 to 5 working days for most sites."
  },
  {
    id: 3,
    title: "Engineering Surveys",
    description: "Precision survey support throughout the construction lifecycle, from initial site control and setting out to as-built verification and structural monitoring.",
    icon: "HardHat",
    slug: "engineering-surveys",
    image: "/images/engineering_survey.png",
    details: "Engineering surveys translate design drawings into reality on the ground. From the first peg to the final as-built check, our survey team ensures your project is built exactly to specification.\n\n### Services We Provide\n- Site control establishment — placing reference points for all construction activities\n- Setting out — transferring design coordinates and levels onto the physical site\n- As-built surveys — verifying that completed works match the approved design\n- Deformation and settlement monitoring — tracking structural movement over time\n- Volume calculations — quantifying earthworks for payment certification\n\n### Sectors We Serve\n1. Residential and commercial building projects\n2. Road and highway construction\n3. Bridge and flyover projects\n4. Industrial facilities and warehousing\n5. Estate and housing development layouts\n\n### How We Work\n1. Pre-construction — establish primary and secondary control networks tied to national datum\n2. During construction — periodic setting out and level checks at each milestone\n3. Post-construction — full as-built survey and final compliance documentation\n\n### Quality Assurance\nEvery setting-out operation is independently verified before construction proceeds. This double-check protocol eliminates costly rework and project delays."
  },
  {
    id: 4,
    title: "GIS & Mapping",
    description: "Geographic Information Systems solutions that transform raw spatial data into actionable intelligence: powering informed decisions for estate developers, government agencies, and enterprises.",
    icon: "Globe",
    slug: "gis-mapping",
    image: "/images/project-4.jpeg",
    details: "GIS goes beyond traditional mapping. It layers multiple datasets — land use, infrastructure, demographics, and environmental data — to reveal patterns and insights that spreadsheets alone cannot show.\n\n### Our GIS Capabilities\n- Spatial database design and geodatabase management\n- Thematic map production — land use, zoning, flood risk, vegetation\n- Georeferencing of satellite imagery and aerial photographs\n- Asset mapping for utility companies (power, water, telecoms)\n- Web-based interactive map applications\n\n### Applications\n1. Estate development planning — mapping plot layouts, road networks, and infrastructure corridors\n2. Environmental impact assessment — overlaying ecological and topographic data\n3. Utility network management — tracking assets for maintenance and expansion\n4. Government land administration — digitising land records for transparency\n5. Agricultural planning — soil classification and farm boundary mapping\n\n### Deliverables\n- High-resolution thematic maps in A0, A1, or custom sizes\n- Digital geodatabases compatible with ArcGIS and QGIS\n- Web map services for online viewing and collaboration\n- Analytical reports with spatial statistics and recommendations\n\n### Technology Stack\nWe use industry-standard Esri ArcGIS Pro, QGIS, and Google Earth Engine alongside high-accuracy GNSS data collection to ensure our mapping products meet the highest quality benchmarks."
  },
  {
    id: 5,
    title: "Hydrographic Surveys",
    description: "Mapping of underwater terrain and water body characteristics, supporting dredging, marine construction, port development, and environmental monitoring.",
    icon: "Layers",
    slug: "hydrographic-surveys",
    image: "/images/d/Shallow-Inland-Water-Bathymetry-Using-the-Kongsberg-GeoAcoustics-GeoSwath-System-Fitted-to-an-USV-usv-picture.webp",
    details: "Hydrographic surveys measure the depth and shape of water bodies, including rivers, lagoons, harbours, and offshore areas. This data is critical for safe navigation, construction planning, and environmental compliance.\n\n### What We Measure\n- Water depth (bathymetry) at dense survey intervals\n- Seabed and riverbed morphology\n- Sediment composition and sub-bottom profiling\n- Tidal levels and water current patterns\n- Shoreline position and change over time\n\n### Applications\n1. Dredging volume estimation and progress monitoring\n2. Port and jetty design and construction support\n3. Bridge and pipeline river-crossing design\n4. Flood modelling and drainage channel assessment\n5. Sand search and borrow pit delineation\n\n### Equipment\n- Single-beam and multi-beam echo sounders\n- RTK GNSS for precise positioning on water\n- Tide gauges for tidal correction\n- Survey-grade boats and safety equipment\n\n### Deliverables\n- Bathymetric contour charts with depth annotations\n- Cross-section profiles at specified intervals\n- Volume calculation reports for dredging\n- Digital data in industry-standard formats (XYZ, DXF, S-57)"
  },
  {
    id: 6,
    title: "Route Surveys",
    description: "End-to-end surveying for linear infrastructure projects like roads, pipelines, transmission lines, and railway corridors, from feasibility through to construction.",
    icon: "MapPin",
    slug: "route-surveys",
    image: "/images/whatsapp_20260210_153030.jpg",
    details: "Route surveys provide the spatial framework for planning and constructing linear infrastructure. Whether it is a new highway, gas pipeline, or power transmission line, accurate alignment data is the starting point.\n\n### Our Route Survey Services\n- Reconnaissance surveys — identifying optimal route corridors\n- Preliminary alignment surveys — establishing centre lines with profile and cross-sections\n- Right-of-way (RoW) acquisition surveys — defining land parcels affected by the corridor\n- Final location surveys — precise setting out for construction\n- As-built surveys — documenting the completed alignment\n\n### Sectors\n1. Roads and highways — Federal, State, and Local Government projects\n2. Oil and gas pipelines — onshore and swamp terrain\n3. Power transmission lines — 33kV, 132kV, and 330kV corridors\n4. Railway and light rail alignments\n5. Water supply and drainage channels\n\n### Deliverables\n- Alignment plans with coordinates, bearings, and distances\n- Longitudinal and cross-sectional profiles\n- Right-of-way strip maps showing affected parcels and structures\n- Volume computation for earthworks\n- Digital data in CAD and GIS-ready formats\n\n### Our Track Record\nSourceline Limited has delivered route surveys across Lagos, Ogun, Oyo, and other states in Nigeria, supporting some of the region's most critical infrastructure development programmes."
  }
];

export const projects = [
  {
    id: 1,
    title: "Isimi",
    category: "Residential",
    location: "Epe, Lagos",
    image: "/images/20250516_111224.jpg.jpeg",
    gallery: [
      "/images/20250516_111224.jpg.jpeg",
      "/images/isimi/WhatsApp Image 2026-02-10 at 3.16.20 PM.jpeg",
      "/images/isimi/WhatsApp Image 2026-02-10 at 3.30.16 PM (1).jpeg",
      "/images/isimi/WhatsApp Image 2026-02-10 at 3.30.20 PM (1).jpeg",
      "/images/isimi/WhatsApp Image 2026-02-10 at 3.30.21 PM (1).jpeg"
    ],
    description: "Topographic and boundary survey for the Isimi Lagos resort and residential estate, covering terrain mapping, contour analysis, and plot delineation across the expansive waterfront development.",
    details: "Isimi Lagos is a premium waterfront resort and residential estate located in Epe, Lagos. Sourceline Limited was engaged to carry out a comprehensive topographic and boundary survey of the entire development area. Our scope included detailed contour mapping to inform drainage design and Finished Floor Level recommendations, precise perimeter boundary definition to secure the estate's land title documentation, and individual plot demarcation for the master plan layout. The project's waterfront location required careful elevation profiling to assess flood risk zones and inform the civil engineering design. All deliverables were prepared to SURCON standards and submitted alongside the planning application.",
    services: ["Topographic Survey", "Boundary Demarcation", "Contour Mapping", "Flood Risk Assessment", "Plot Delineation", "Survey Plan Production"]
  },
  {
    id: 2,
    title: "Frontline",
    category: "Residential",
    location: "Bogije, Lagos",
    image: "/images/20250516_130158.jpg.jpeg",
    description: "Full estate layout survey including road alignment setting out, individual plot demarcation, and boundary beacon placement for this fast-developing residential community.",
    details: "The Frontline estate in Bogije, Lagos is a rapidly growing residential community. Sourceline was commissioned to deliver the complete estate layout survey — from perimeter boundary establishment to internal plot subdivision and road network alignment. Our team established primary control points across the site, set out the road centrelines according to the approved master plan, and demarcated individual plots with permanent concrete beacons. Each plot was assigned coordinates and documented on the final survey plan. The work was completed within the agreed timeline, enabling the developer to commence sales and infrastructure construction without delay.",
    services: ["Estate Layout Survey", "Road Alignment Setting Out", "Plot Demarcation", "Beacon Placement", "Coordinate Charting", "Survey Plan Production"]
  },
  {
    id: 3,
    title: "Westwood",
    category: "Residential",
    location: "Ibeju-Lekki, Lagos",
    image: "/images/20250516_115155.jpg.jpeg",
    description: "Comprehensive boundary and topographic survey for the Westwood residential estate, establishing plot corners, road setbacks, and drainage corridors for the master plan.",
    details: "Westwood is a residential estate located in the fast-growing Ibeju-Lekki corridor of Lagos. Sourceline Limited provided a full boundary and topographic survey to support the estate's master plan development. The survey established the perimeter boundary using RTK GNSS observations, mapped existing terrain features including natural drainage channels, and defined road setback lines in accordance with planning regulations. Our contour data enabled the civil engineer to design an effective stormwater management system. All plot corners were marked with concrete beacons and coordinated for the approved layout plan.",
    services: ["Boundary Survey", "Topographic Mapping", "Drainage Corridor Mapping", "Road Setback Definition", "Beacon Installation", "Master Plan Support"]
  },
  {
    id: 4,
    title: "Eastamber",
    category: "Residential",
    location: "Ibeju-Lekki, Lagos",
    image: "/images/20250516_121355.jpg.jpeg",
    description: "Precision survey and setting out for the Eastamber estate development, including perimeter boundary definition, internal road layout, and infrastructure corridor mapping.",
    details: "Eastamber estate in Ibeju-Lekki required a precision survey to support the developer's masterplan. Sourceline's scope included establishing the estate perimeter using high-accuracy GNSS measurements, setting out the internal road network, and mapping utility corridors for power and water supply infrastructure. The topographic component captured existing ground levels across the entire site, providing the design team with reliable data for earthworks estimation. Our survey plan documented every plot with its unique coordinates, area, and setback dimensions, meeting all requirements for regulatory approval and title registration.",
    services: ["Perimeter Boundary Survey", "Setting Out", "Infrastructure Corridor Mapping", "Topographic Mapping", "Earthworks Estimation Support", "Survey Plan Production"]
  },
  {
    id: 5,
    title: "Orangeville",
    category: "Residential",
    location: "Lakowe, Lagos",
    image: "/images/project-placeholder.png",
    description: "Full boundary survey and estate layout for the Orangeville residential development, including perimeter definition, plot subdivision, and road network setting out.",
    details: "Orangeville is a residential development situated in Lakowe, Lagos. Sourceline Limited was engaged for the complete survey scope — from perimeter boundary definition through to individual plot demarcation and road network setting out. Our field team used RTK GNSS and total station equipment to achieve centimetre-level accuracy across the entire site. The survey captured the natural terrain, enabling the design of appropriate drainage solutions. We delivered a comprehensive survey plan showing all plot boundaries, road centrelines, and utility corridors, supporting the developer's planning application and subsequent construction phase.",
    services: ["Boundary Survey", "Estate Layout", "Plot Subdivision", "Road Network Setting Out", "Terrain Mapping", "Survey Plan Production"]
  },
  {
    id: 6,
    title: "Southern Green",
    category: "Residential",
    location: "Ibeju-Lekki, Lagos",
    image: "/images/20251029_104101.jpg.jpeg",
    description: "Topographic mapping and boundary demarcation for Southern Green estate, featuring detailed contour analysis to guide earthworks planning and drainage design.",
    details: "Southern Green estate is located in the developing Ibeju-Lekki corridor. Sourceline was tasked with providing topographic mapping and boundary demarcation to support the estate development. Our detailed contour survey at 0.5m intervals provided the engineering team with precise data for cut-and-fill calculations, reducing earthworks costs significantly. The boundary survey established all perimeter points with high-precision GNSS and permanent beacons were installed at each corner. Cross-sectional profiles were generated for the proposed road network, and all data was delivered in both PDF and CAD formats for seamless integration with the design workflow.",
    services: ["Topographic Mapping", "Boundary Demarcation", "Contour Analysis", "Cross-Section Profiles", "Beacon Installation", "CAD Data Delivery"]
  },
  {
    id: 7,
    title: "Greenwich",
    category: "Residential",
    location: "Ibeju-Lekki, Lagos",
    image: "/images/20250902_135243.jpg.jpeg",
    description: "Comprehensive estate survey for Greenwich, encompassing boundary establishment, individual plot setting out, and utility corridor mapping for the residential layout.",
    details: "Greenwich is a residential estate in Ibeju-Lekki that required a complete suite of surveying services. Sourceline's team established primary and secondary control networks across the site, carried out perimeter boundary surveys tied to the national coordinate system, and set out individual plots according to the approved layout plan. Utility corridors for electricity, water, and drainage were mapped and documented. The project required close coordination with the estate developers and their architects to ensure the survey data aligned perfectly with the design intent. Final deliverables included SURCON-compliant survey plans and a full coordinate schedule.",
    services: ["Boundary Establishment", "Plot Setting Out", "Control Network Setup", "Utility Corridor Mapping", "Coordinate Scheduling", "SURCON-Compliant Plans"]
  },
  {
    id: 8,
    title: "Edenview",
    category: "Residential",
    location: "Eleko, Lagos",
    image: "/images/20260204_120313.jpg.jpeg",
    description: "Precision boundary and topographic survey for Edenview estate — including beacon placement, terrain profiling, and detailed plan production for title registration.",
    details: "Edenview estate in Eleko, Lagos engaged Sourceline for a precision boundary and topographic survey. The primary objective was to produce a survey plan suitable for Certificate of Occupancy processing and title registration. Our team established the estate's perimeter using RTK GNSS, installed permanent concrete beacons at all boundary corners, and conducted a detailed topographic survey capturing the terrain profile across the development. Level data was used by the project engineers to determine appropriate Finished Floor Levels and drainage gradients. The completed survey plan was charted at the Surveyor General's office and submitted alongside the developer's C of O application.",
    services: ["Boundary Survey", "Beacon Placement", "Topographic Survey", "Terrain Profiling", "C of O Support", "Surveyor General Charting"]
  },
  {
    id: 9,
    title: "Milton",
    category: "Residential",
    location: "Ibeju-Lekki, Lagos",
    image: "/images/20250515_134156.jpg.jpeg",
    description: "Estate perimeter survey and internal layout for Milton — covering plot demarcation, road alignment, and right-of-way mapping for infrastructure planning.",
    details: "Milton estate in Ibeju-Lekki engaged Sourceline to deliver a perimeter survey and internal layout for the residential development. The project scope included boundary re-establishment from existing title documents, new plot demarcation for the approved layout, and road centreline setting out. A key component was the right-of-way mapping for the proposed access road, which required coordination with adjoining landowners. Our team produced detailed survey plans showing all plot dimensions, areas, and coordinates, along with cross-sections of the road corridor. All documentation was prepared to support both planning approval and subsequent land title processing.",
    services: ["Perimeter Survey", "Plot Demarcation", "Road Alignment", "Right-of-Way Mapping", "Cross-Section Profiles", "Title Documentation Support"]
  },
  {
    id: 10,
    title: "Richfield Screen 1",
    category: "Residential",
    location: "Bogije, Lagos",
    image: "/images/20260204_120302.jpg.jpeg",
    description: "Topographic and boundary survey for Richfield Screen 1, including elevation mapping, plot corner establishment, and survey plan preparation for regulatory approval.",
    details: "Richfield Screen 1 in Bogije, Lagos required a detailed topographic and boundary survey to support the estate's planning application. Sourceline delivered a complete elevation mapping of the site, establishing contour lines that informed the drainage and road design. The boundary survey confirmed the estate's perimeter against existing cadastral records, and individual plot corners were established with concrete beacons. Our team prepared the survey plan to SURCON standards, including all plot dimensions, coordinate schedules, and area computations. The plan was successfully used for the estate's regulatory approval and sales documentation.",
    services: ["Topographic Survey", "Boundary Survey", "Elevation Mapping", "Beacon Placement", "Area Computation", "Regulatory Plan Preparation"]
  },
  {
    id: 11,
    title: "Dwell Enclave",
    category: "Residential",
    location: "Abijo, Lagos",
    image: "/images/20251027_125331.jpg.jpeg",
    description: "Full boundary definition and layout survey for Dwell Enclave — a private residential community requiring precision plot demarcation and perimeter beacon installation.",
    details: "Dwell Enclave is an exclusive private residential community in Abijo, Lagos. The developer commissioned Sourceline to provide a full boundary definition and layout survey. Given the premium nature of the development, precision was paramount — every plot corner was established to centimetre-level accuracy using RTK GNSS, and permanent countersunk beacons were installed to prevent disturbance. The topographic component mapped existing vegetation, adjacent structures, and natural drainage features. Our survey plan included detailed setback dimensions, road reserves, and green area allocations as specified by the approved master plan. Deliverables were provided in both hardcopy and digital CAD format.",
    services: ["Boundary Definition", "Precision Plot Demarcation", "Beacon Installation", "Vegetation Mapping", "Setback Documentation", "CAD Plan Delivery"]
  },
  {
    id: 12,
    title: "The Icon",
    category: "Residential",
    location: "Sangotedo, Lagos",
    image: "/images/20250906_135608.jpg.jpeg",
    description: "Engineering and boundary survey for The Icon estate development — supporting structural design with detailed site control, level benchmarks, and as-built documentation.",
    details: "The Icon estate in Sangotedo, Lagos required both engineering and boundary survey support. Sourceline established a precise site control network comprising primary benchmarks and reference points for the construction team. The boundary survey verified the estate's perimeter and individual plots against the approved plan. During construction, our team provided periodic level checks and setting-out verification to ensure buildings and roads were positioned accurately. Post-construction, we carried out an as-built survey documenting the final positions of all structures and infrastructure. The complete documentation package supported the developer's compliance reporting and handover process.",
    services: ["Engineering Survey", "Boundary Survey", "Site Control Network", "Level Benchmarks", "Setting-Out Verification", "As-Built Documentation"]
  },
  {
    id: 13,
    title: "Morewa 1 & 2",
    category: "Residential",
    location: "Lagos",
    image: "/images/project-placeholder.png",
    description: "Boundary survey and estate layout for Morewa Phases 1 and 2 — covering perimeter demarcation, plot subdivision, road centreline establishment, and beacon placement across both development phases.",
    details: "Morewa 1 & 2 is a multi-phase residential development in Lagos. Sourceline was engaged to deliver boundary surveys and estate layout for both phases of the project. The scope required careful coordination to ensure the Phase 2 layout integrated seamlessly with the completed Phase 1 infrastructure. Our team established the perimeter boundaries for both phases, subdivided the land into individual plots according to the approved master plan, and set out road centrelines with appropriate alignments. Permanent beacons were installed at all plot corners, and coordinate schedules were prepared for both phases. The survey plans supported the developer's regulatory submissions and land sales documentation.",
    services: ["Multi-Phase Survey", "Boundary Demarcation", "Plot Subdivision", "Road Centreline Setting Out", "Beacon Placement", "Coordinate Scheduling"]
  },
  {
    id: 14,
    title: "Downtown Homes",
    category: "Residential",
    location: "Lagos",
    image: "/images/project-placeholder.png",
    description: "Comprehensive topographic and boundary survey for Downtown Homes estate — including terrain profiling, plot corner establishment, and survey plan production for title documentation and building approval.",
    details: "Downtown Homes is a residential estate development in Lagos that required a comprehensive survey to support both title documentation and building plan approval. Sourceline delivered a detailed topographic survey capturing the existing terrain, enabling the design team to plan foundation levels and drainage effectively. The boundary survey defined the estate perimeter using RTK GNSS tied to the national coordinate system, and individual plots were demarcated with permanent concrete beacons. The survey plan included all plot coordinates, dimensions, and area computations, and was charted at the Surveyor General's office. This documentation formed the basis of the developer's Certificate of Occupancy application and sales agreements.",
    services: ["Topographic Survey", "Boundary Survey", "Terrain Profiling", "Plot Corner Establishment", "Survey Plan Charting", "C of O Application Support"]
  },
  {
    id: 15,
    title: "Urban Prime 1",
    category: "Residential",
    location: "Ogombo, Lagos",
    image: "/images/20250516_120004.jpg.jpeg",
    description: "Detailed topographic mapping and estate layout survey covering plot subdivision, access road alignment, and contour analysis for effective drainage planning.",
    details: "Urban Prime 1 in Ogombo, Lagos is the first estate in the Urban Prime series. Sourceline provided a detailed topographic mapping and estate layout survey. The topographic data captured contours at 0.5m intervals, spot heights across the site, and mapped all existing features including access roads, fencing, and vegetation. This data informed the estate's drainage design and road grading. The layout survey subdivided the estate into individual plots, established road centrelines, and defined utility corridors. All plot corners were marked with concrete beacons and coordinated. The comprehensive survey plan has been used for estate management, plot sales, and ongoing development coordination.",
    services: ["Topographic Mapping", "Estate Layout Survey", "Plot Subdivision", "Contour Analysis", "Road Alignment", "Drainage Design Support"]
  },
  {
    id: 16,
    title: "Urban Prime 2",
    category: "Residential",
    location: "Ogombo, Lagos",
    image: "/images/project-placeholder.png",
    description: "Extension survey for the Urban Prime series — boundary re-establishment, new plot demarcation, and as-built verification of completed infrastructure within the estate.",
    details: "Urban Prime 2 is the second phase of the Urban Prime development in Ogombo, Lagos. Sourceline was engaged to extend the survey framework from Urban Prime 1 into the new phase. This included boundary re-establishment from existing title documents, new plot demarcation according to the Phase 2 layout plan, and as-built verification of infrastructure completed in Phase 1. The survey ensured seamless continuity between the two phases — road alignments, drainage corridors, and utility paths were verified to connect properly. Plot coordinates follow the same reference system as Phase 1, enabling unified estate management across both developments.",
    services: ["Extension Survey", "Boundary Re-establishment", "Plot Demarcation", "As-Built Verification", "Phase Integration", "Coordinate Continuity"]
  },
  {
    id: 17,
    title: "Urban Prime 3 Annex",
    category: "Residential",
    location: "Lekki, Lagos",
    image: "/images/20260204_120452.jpg.jpeg",
    description: "Topographical and boundary survey for the annex phase of Urban Prime 3, including contour mapping for flood-risk assessment and infrastructure design support.",
    details: "Urban Prime 3 Annex in Lekki, Lagos is an extension of the Urban Prime 3 development. Sourceline provided topographical and boundary survey services for this annex phase. A key focus was flood-risk assessment — our detailed contour mapping identified low-lying areas susceptible to waterlogging, enabling the design team to specify appropriate filling levels and drainage solutions. The boundary survey defined the annex perimeter and integrated it with the existing Urban Prime 3 coordinate framework. Individual plots were set out according to the approved layout, and all beacons were installed. The survey data was delivered in both digital and hardcopy formats to support ongoing design and construction activities.",
    services: ["Topographical Survey", "Boundary Survey", "Contour Mapping", "Flood Risk Assessment", "Layout Integration", "Digital Data Delivery"]
  },
  {
    id: 18,
    title: "Urban Prime 3 Phase 1",
    category: "Residential",
    location: "Lekki, Lagos",
    image: "/images/20260203_101036.jpg.jpeg",
    description: "Phase 1 topographical survey and estate setting out for Urban Prime 3 — including ground profiling, road centreline establishment, and plot coordinate scheduling.",
    details: "Urban Prime 3 Phase 1 in Lekki, Lagos is the primary phase of the Urban Prime 3 development. Sourceline carried out a comprehensive topographical survey and estate setting out. The ground profiling data — captured at high density using RTK GNSS and total station — formed the basis for earthworks design, including cut-and-fill computations for the road network and building platforms. Road centrelines were set out according to the approved engineering drawings, and individual plots were demarcated with concrete beacons. A detailed coordinate schedule was produced for every plot, and the final survey plan was prepared for regulatory submission and title processing.",
    services: ["Topographical Survey", "Estate Setting Out", "Ground Profiling", "Road Centreline Setting Out", "Coordinate Scheduling", "Regulatory Plan Submission"]
  },
  {
    id: 19,
    title: "Urban Prime 3 Phase 2",
    category: "Residential",
    location: "Lekki, Lagos",
    image: "/images/dji_fly_20260128_125210_0_1769601130705_photo_low_quality.jpg.jpeg",
    description: "Continuation survey for Phase 2 of Urban Prime 3, covering new plot demarcation, road extension alignment, and integration with the Phase 1 coordinate framework.",
    details: "Urban Prime 3 Phase 2 in Lekki, Lagos is the continuation of the Urban Prime 3 development. Sourceline was re-engaged to extend the survey into this second phase. The work required precise integration with the Phase 1 coordinate framework to ensure road alignments, drainage channels, and utility corridors connected seamlessly. New plots were demarcated according to the Phase 2 layout, and roads were set out as extensions of the Phase 1 network. Our team verified all connecting points on-site before commencing Phase 2 setting out, eliminating the risk of misalignment. The completed survey plan covers both phases and serves as the unified reference document for the entire development.",
    services: ["Continuation Survey", "Phase Integration", "Plot Demarcation", "Road Extension Alignment", "Connection Point Verification", "Unified Survey Plan"]
  },
  {
    id: 20,
    title: "Urban Prime 4 Land",
    category: "Residential",
    location: "Lekki, Lagos",
    image: "/images/20250515_135535.jpg.jpeg",
    description: "Land identification survey and perimeter boundary demarcation for Urban Prime 4, with coordinate verification at the Surveyor General's office and beacon installation.",
    details: "Urban Prime 4 Land in Lekki, Lagos is the newest addition to the Urban Prime portfolio. Sourceline was engaged for the land identification survey, verifying that the physical land parcel matched the title documentation and confirming its coordinates against the Surveyor General's records. The perimeter boundary was established using high-precision RTK GNSS, and permanent concrete beacons were installed at all corners. The survey plan was charted at the Lagos State Surveyor General's office to confirm the parcel's position within the cadastral framework. This documentation provides the developer with a legally secure foundation for future planning, subdivision, and development of the estate."
    , services: ["Land Identification Survey", "Perimeter Boundary Demarcation", "Coordinate Verification", "Beacon Installation", "Surveyor General Charting", "Title Verification"]
  }
];

export const team = [
  {
    id: 1,
    name: principal.displayName,
    position: "Principal Surveyor & Managing Director",
    surcon_number: `SURCON Reg. No. ${principal.surconNumber}`,
    image: principal.portrait,
    bio: `Over 20 years of professional practice in land surveying and geoinformatics. SURCON Registered Surveyor (Reg. No. ${principal.surconNumber}) and Member of the Nigerian Institution of Surveyors (mnis).`
  },
  {
    id: 11,
    name: "Olanrewaju Hammed",
    position: "Pupil Surveyor",
    surcon_number: null,
    image: "/images/team/WhatsApp Image 2026-03-05 at 10.39.08 AM.jpeg",
    bio: "Technical support specialist responsible for equipment maintenance and precision field logistics."
  },
  {
    id: 5,
    name: "Ogunyomi Oluwadamilare",
    position: "Survey Technologist",
    surcon_number: null,
    image: "/images/IMG-20250517-WA0052.jpg.jpeg",
    bio: "Detail-oriented professional with a focus on topographic mapping and construction setting out support."
  },
  {
    id: 7,
    name: "Adebayo Nafisat Atinuke",
    position: "Pupil Surveyor",
    surcon_number: null,
    image: "/images/Adebayo Nafisat Atinuke.jpeg",
    bio: "Graduate surveyor undergoing professional training. Eager to learn and contribute to project success."
  },
  {
    id: 8,
    name: "Ogunsola Isreal Gbenga",
    position: "Pupil Surveyor",
    surcon_number: null,
    image: "/images/team/image.png",
    bio: "Developing expertise in cadastral surveying and geoinformatics under senior mentorship."
  },
  {
    id: 9,
    name: "Odibenuah Eugene",
    position: "Pupil Surveyor",
    surcon_number: null,
    image: "/images/20260209_115955.jpg.jpeg",
    bio: "Passionate about GIS and remote sensing applications in modern surveying practices."
  },
  {
    id: 4,
    name: "Omotosho Kudrat Febisola",
    position: "Survey Technologist",
    surcon_number: null,
    image: "/images/team/WhatsApp Image 2026-03-05 at 10.01.50 AM.jpeg",
    bio: "Skilled in field data collection and equipment operation. Supports technical operations for complex projects."
  },
  {
    id: 6,
    name: "Ajibade Opeyemi ",
    position: "Survey Technician",
    surcon_number: null,
    image: "/images/team/WhatsApp Image 2026-03-05 at 10.07.31 AM.jpeg",
    bio: "Dedicated field technician ensuring data accuracy and efficiency during site operations."
  },
  {
    id: 10,
    name: "Gabriel Emmanuel",
    position: "Survey Technician",
    surcon_number: null,
    image: "/images/newpic/tinywow_IMG_5705_89632600.jpg",
    bio: "Focused on mastering field instrumentation and survey computations for accurate plan production."
  },
  {
    id: 12,
    name: "Joseph  Sarah",
    position: "Personal Assistant",
    surcon_number: null,
    image: "/images/WhatsApp Image 2026-03-26 at 2.22.21 PM.jpeg",
    bio: "Provides executive support to the Principal Partner, ensuring smooth daily operations."
  },
  {
    id: 2,
    name: "Anuoluwapo Adeola A.",
    position: "Secretary",
    surcon_number: null,
    image: "/images/team/IMG_5559.JPG",
    bio: "Efficiently manages office correspondence, appointments, and record-keeping."
  },
  {
    id: 3,
    name: "Abdulqudus Shukurah F.",
    position: "Survey Technologist",
    surcon_number: null,
    image: "/images/team/Gemini_Generated_Image_rfvl6prfvl6prfvl.png",
    bio: "Manages equipment deployment and team mobilization to ensuring projects start on time."
  }
];

export const blogPosts = [
  {
    id: 1,
    title: "Understanding Land Titles in Nigeria: C of O vs. Governor's Consent",
    excerpt: "Navigating the complexities of land documentation can be daunting. Learn the key differences between a Certificate of Occupancy and Governor's Consent, and why you need them.",
    category: "Real Estate Guide",
    author: "Odibenuah Eugene",
    published_at: "2026-02-15",
    image: "/images/whatsapp_20260212_105308.jpg",
    slug: "understanding-land-titles-nigeria",
    content: `
Navigating the Nigerian real estate market requires a solid understanding of land titles. Two of the most commonly mentioned documents are the **Certificate of Occupancy (C of O)** and **Governor's Consent**. Many buyers confuse the two or assume one is superior to the other. In this guide, we clarify their differences and importance.

## What is a Certificate of Occupancy (C of O)?
A C of O is an official document issued by the State Government that certifies the ownership of a piece of land for a period of 99 years. It is the highest form of title for land that has never been registered before.
*   **When is it issued?** It is issued to the first person to own that land (e.g., buying directly from the government or a family land that has never had a C of O).
*   **Key Feature:** There can only be **one** C of O for a piece of land.

## What is Governor's Consent?
If you buy land that *already* has a C of O, the government cannot issue another C of O. Instead, the transaction (transfer of ownership) must be consented to by the Governor. This approval is called **Governor's Consent**.
*   **Why is it needed?** The Land Use Act of 1978 vests all land in the Governor. Therefore, any transaction (sale, mortgage, gift) requires the Governor's consent to be legally valid.
*   **Validity:** It validates the Deed of Assignment used to transfer the land from the seller to you.

## Which is Better?
Neither is "better"—they serve different stages of ownership.
*   If the land is "virgin" (unregistered), you process a **C of O**.
*   If the land has a C of O, you process **Governor's Consent**.

## Why You Need a Registered Surveyor
Before paying for any land, you must conduct a **Chart/Search** at the Surveyor General's office. A registered surveyor will pick the coordinates of the land and verify its status:
1.  Is it free from government acquisition?
2.  Does it have a valid title?
3.  Are the coordinates consistent with the documents provided?

At **Sourceline Limited**, we assist clients in verifying land status before purchase, saving you from buying committed land or falling victim to scams. Contact us today for a pre-purchase survey.
    `
  },
  {
    id: 2,
    title: "The Importance of Topographic Surveys for Construction Projects",
    excerpt: "Before you break ground, understanding the lay of the land is crucial. Discover how topographic surveys prevent costly mistakes and ensure structural integrity.",
    category: "Construction",
    author: "Ogunyomi Oluwadamilare",
    published_at: "2026-02-10",
    image: "/images/whatsapp_20260210_153030.jpg",
    slug: "importance-of-topographic-surveys",
    content: `
Every successful construction project starts with a good map. A **Topographic Survey** is that map. Unlike a simple boundary survey that shows you *where* your land is, a topographic survey shows you *what* is on your land.

## What Does a Topographic Survey Show?
It maps the physical features of the property, both natural and man-made:
*   **Elevations & Contours:** High and low points, slopes, and depressions.
*   **Physical Features:** Trees, rocks, streams, and existing buildings.
*   **Utilities:** Visible utility poles, manholes, and drainage lines.

## Why is it Crucial for Construction?

### 1. Flood Prevention & Drainage Design
Lagos is prone to flooding. A topographic survey reveals the natural flow of water on your site. Architects and engineers use this data to design proper drainage systems and determine the "Finished Floor Level" (FFL) to ensure your building sits above flood levels.

### 2. Accurate Cost Estimation
If your site is steep, you may need expensive cutting and filling (earthworks). Without a topo survey, these costs are unknown until construction starts, leading to budget blowouts. Knowing the volume of earth to move beforehand allows for precise budgeting.

### 3. Structural Integrity
Understanding the terrain helps structural engineers design the right foundation. Building on a slope requires different engineering than building on flat land.

### 4. Regulatory Compliance
For many commercial and multi-story residential projects in Lagos, a topographic survey is a mandatory requirement for building plan approval.

At **Sourceline Limited**, we use advanced Total Stations and GNSS equipment to produce highly accurate topographic maps. Don't build blind—let us help you see your site clearly.
    `
  },
  {
    id: 3,
    title: "5 Common Land Surveying Myths Debunked",
    excerpt: "Is a survey only necessary when buying land? Do fences mark true boundaries? We debunk common myths that could cost property owners millions.",
    category: "Education",
    author: "Adebayo Nafisat Atinuke",
    published_at: "2026-02-01",
    image: "/images/d/WhatsApp Image 2026-04-05 at 7.34.36 PM (1).jpeg",
    slug: "common-land-surveying-myths",
    content: `
Land surveying is a technical profession often misunderstood by the public. These misconceptions can lead to costly property disputes. Let's debunk the top 5 myths we encounter in Nigeria.

### Myth 1: "I don't need a survey; there's already a fence."
**Fact:** Fences are often built in the wrong place. A neighbor might have encroached on your land, or the previous owner might have fenced less than they owned. Only a survey plan signed by a Registered Surveyor proves the true legal boundaries.

### Myth 2: "Surveying is just for buying and selling."
**Fact:** You need a survey for:
*   Mortgaging your property (banks require it).
*   Obtaining building plan approval.
*   Resolving boundary disputes with neighbors.
*   Subdividing land for inheritance or sale.

### Myth 3: "Any surveyor can sign my plan."
**Fact:** Only a **SURCON-registered surveyor** is legally authorized to sign and seal a survey plan in Nigeria. Plans produced by quacks are inadmissible in court and rejected by the Ministry of Lands. Always verify your surveyor's credentials.

### Myth 4: "GPS on my phone is accurate enough."
**Fact:** Handheld GPS or phone GPS has an accuracy of 3-10 meters. This is fine for navigation but terrible for property boundaries. Professional survey equipment (RTK GNSS) has millimeter-level accuracy. A 3-meter error in Lagos could mean losing a whole strip of land worth millions!

### Myth 5: "Once surveyed, the beacons last forever."
**Fact:** Concrete beacons can be moved, destroyed, or buried. However, the *data* (coordinates) lasts forever. If your beacons are missing, a surveyor can use the original coordinates to re-establish them exactly where they were.

Don't rely on guesswork. Trust the professionals at **Sourceline Limited** for accurate, legally binding survey services.
    `
  },
  {
    id: 4,
    title: "How GIS Technology is Transforming Urban Planning in Lagos",
    excerpt: "From flood risk analysis to smart city development, see how Geographic Information Systems (GIS) are reshaping the future of Lagos infrastructure.",
    category: "Technology",
    author: "Gabriel Emmanuel",
    published_at: "2026-01-25",
    image: "/images/project-4.jpeg",
    slug: "gis-transforming-urban-planning",
    content: `
Lagos is a megacity with complex challenges: traffic congestion, flooding, and rapid population growth. Traditional mapping methods are no longer enough. Enter **Geographic Information Systems (GIS)**—a technology that captures, analyzes, and presents spatial data.

## What is GIS?
GIS allows us to visualize data on a map. It layers information (like roads, buildings, population density, water bodies) to reveal patterns and trends that spreadsheets can't show.

## Applications in Lagos

### 1. Flood Risk Management
By mapping elevation data and drainage channels, GIS helps identify areas at high risk of flooding. Urban planners can simulate rainfall events to design better drainage networks and warn residents in vulnerable zones.

### 2. Smart Transportation
GIS analyzes traffic patterns to optimize road networks. It helps decide where to build new bridges, bus terminals, or rail lines to reduce congestion.

### 3. Land Administration
The Lagos State Geographic Information System (LAGIS) has digitized land records. This reduces the risk of double allocation and makes title verification faster and more transparent.

### 4. Utility Management
Power and water companies use GIS to map their assets (transformers, pipes). This makes maintenance easier—when a fault occurs, they know exactly where to dig.

## Sourceline's GIS Services
At Sourceline Limited, we don't just collect data; we turn it into intelligence. We provide GIS solutions for estate developers, agricultural firms, and government agencies, helping them make data-driven decisions for a sustainable future.
    `
  },
  {
    id: 5,
    title: "A Guide to Buying Land in Lekki Free Trade Zone",
    excerpt: "The Lekki Free Trade Zone is an investment hotspot. Here is a surveyor's guide to due diligence, boundary verification, and securing your investment.",
    category: "Investment",
    author: principal.displayName,
    published_at: "2026-01-15",
    image: "/images/20250516_104441.jpg.jpeg",
    slug: "guide-buying-land-lekki-free-trade-zone",
    content: `
The Lekki Free Trade Zone (LFTZ) axis is arguably the fastest-growing real estate corridor in West Africa. With the Dangote Refinery, Deep Sea Port, and the proposed International Airport, land values here are skyrocketing. However, high reward comes with high risk.

## The Risk: Government Acquisition
A significant portion of land in Ibeju-Lekki is under "Government Acquisition" or "Committed Acquisition" for future projects (agricultural schemes, industrial zones, etc.). Buying committed land means you are buying land the government will eventually take back—often without compensation.

## The Surveyor's Guide to Safe Purchase

### Step 1: Request Coordinates Before Payment
Never pay for land without seeing it and getting the coordinates. Ask the seller for the survey plan or, better yet, take a surveyor to the site to pick "spot coordinates."

### Step 2: Conduct a Land Information Search
Take these coordinates to the Surveyor General's office (or hire us to do it). This search reveals the **status** of the land:
*   **Free:** Safe to buy.
*   **Excision in Progress:** Risky, but potentially safe if the excision is gazetted.
*   **Committed Acquisition:** **DO NOT BUY.** This land is designated for a government purpose.

### Step 3: Check the Title
Ensure the seller has a valid title (C of O, Gazette, or Governor's Consent). A "Deed of Assignment" alone is not proof of ownership if the underlying root title is faulty.

### Step 4: Physical Verification
A topographic survey can reveal if the land is swampy or dry. Swampy land is cheaper to buy but much more expensive to build on (requires sand filling and piling). Factor this into your investment cost.

Investing in Lekki is a smart move, but only if you do your due diligence. **Sourceline Limited** has extensive data on the LFTZ axis. Let us help you verify before you buy.
    `
  }
];

// FAQs shown on the Home, Contact and CEO pages. The pages render these lists
// and the FAQPage structured data is generated from the same lists, so what a
// visitor reads and what search engines are told can never disagree.
export const homeFaqs = [
  {
    question: 'How many years of experience does Sourceline have?',
    answer: 'We have over 10 years of experience delivering precision surveying and geoinformatics services across Nigeria.'
  },
  {
    question: 'How big is your team?',
    answer: `Our professional practice operates under the direct supervision of ${principal.displayName} (SURCON Reg. No. ${principal.surconNumber}, mnis), supported by experienced GIS analysts, certified survey technologists, and precision field crew.`
  },
  {
    question: 'Do you have case studies of past successful projects?',
    answer: 'Yes, we have completed over 200 projects ranging from residential boundary surveys to large-scale infrastructure mapping. You can view our Projects page for detailed case studies.'
  },
  {
    question: 'Does Sourceline have a project minimum?',
    answer: 'We handle projects of all scales, from single parcel boundary verifications to extensive residential estate layouts and engineering corridor surveys. Professional fees are structured strictly in accordance with the SURCON & NIS Scale of Minimum Professional Fees. Contact us to evaluate your project scope.'
  }
];

export const contactFaqs = [
  {
    question: 'How many years of experience does Sourceline have?',
    answer: 'We have over 10 years of experience delivering precision surveying and geoinformatics services across Nigeria.'
  },
  {
    question: 'How big is your team?',
    answer: 'Our team consists of over 20 professionals, including a SURCON-registered surveyor, GIS specialists, survey technologists, and field engineers.'
  },
  {
    question: 'Do you have case studies of past successful projects?',
    answer: 'Yes, please visit our Projects page to see detailed case studies of our residential, commercial, and infrastructure projects.'
  },
  {
    question: 'Does Sourceline have a project minimum?',
    answer: 'We handle projects of all sizes, from single plot boundary surveys to large-scale engineering and mapping projects.'
  }
];

export const principalFaqs = [
  {
    question: 'Who is Fajimi Adebayo Suraj?',
    answer:
      'Fajimi Adebayo Suraj is a Nigerian land surveyor and geoinformatics professional. He is the CEO and Principal ' +
      'Surveyor of Sourceline Limited, a SURCON-registered surveying firm in Sangotedo, Lagos, Nigeria.'
  },
  {
    question: 'Is Fajimi Adebayo Suraj a registered surveyor?',
    answer:
      'Yes. He is registered with the Surveyors Council of Nigeria (SURCON) under registration number ' +
      `${principal.surconNumber} and is a corporate member of the Nigerian Institution of Surveyors (mnis). ` +
      'His status can be checked on SURCON’s public verification register.'
  },
  {
    question: 'What does Fajimi Adebayo Suraj do at Sourceline Limited?',
    answer:
      'As CEO and Principal Surveyor he directs the firm’s boundary surveys, estate layouts, topographic and engineering ' +
      'surveys and geoinformatics consultancy. Survey plans issued by the firm are signed and sealed under his registration.'
  },
  {
    question: 'Which professional bodies does he belong to?',
    answer:
      'He is a corporate member of the Nigerian Institution of Surveyors (NIS) and a verified Full Member of the ' +
      'Association of Private Practising Surveyors of Nigeria (APPSN), Lagos Branch.'
  },
  {
    question: 'Where is Fajimi Adebayo Suraj based?',
    answer:
      'He runs Sourceline Limited from its office at Crown Court Terrace, Vintage Estate, behind Mobil Petrol Station, ' +
      'Sangotedo, Lagos, Nigeria. The firm’s projects cover Lagos and other states in Nigeria.'
  },
  {
    question: 'How can I consult Fajimi Adebayo Suraj about a survey?',
    answer:
      'Through Sourceline Limited: call or WhatsApp +234 803 461 8227, email fajimi.adebayo@sourcelineltd.com, or submit the ' +
      'enquiry form on the Contact page. Consultations are booked through the firm’s office.'
  }
];
