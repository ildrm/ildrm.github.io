export const skills=[
 {id:'backend',label:'Backend',title:'Backend & API engineering',kind:'code',icon:'{ }',description:'Designing robust, maintainable services and integrations, from PHP applications to modern Node.js architectures and service APIs.',tags:['PHP','Laravel','Symfony','Node.js','NestJS','Express','REST','GraphQL','Socket.IO']},
 {id:'frontend',label:'Frontend',title:'Frontend & product interfaces',kind:'interface',icon:'▤',description:'Building responsive, accessible interfaces and complete product experiences using modern JavaScript, TypeScript, and component-driven frameworks.',tags:['React','Next.js','TypeScript','JavaScript','Redux','Tailwind CSS','HTML','CSS']},
 {id:'data',label:'Data engineering',title:'Data engineering & pipelines',kind:'pipeline',icon:'⇄',description:'Developing ETL workflows, distributed processing, analytical datasets, and decision-support systems across modern data platforms.',tags:['Apache NiFi','Apache Doris','Apache Flink','BigQuery','Superset','Python','Java']},
 {id:'database',label:'Databases',title:'Database engineering',kind:'database',icon:'◉',description:'Working with relational, analytical, document, and in-memory database technologies; designing data structures and optimizing query performance.',tags:['MySQL','PostgreSQL','MongoDB','Redis','SQL Server','Apache Doris','BigQuery']},
 {id:'infra',label:'DevOps & Linux',title:'Infrastructure & DevOps',kind:'server',icon:'▥',description:'Configuring and operating Linux servers, containerized services, and delivery workflows that support reliable application environments.',tags:['Linux','Debian','Ubuntu','CentOS','Docker','Docker Compose','NGINX','Git','Jenkins','CI/CD']},
 {id:'ai',label:'AI & Automation',title:'AI integration & automation',kind:'neural',icon:'✳',description:'Connecting large language models, retrieval-augmented generation, and automated workflows to practical software products.',tags:['Python','LLM integration','RAG','n8n','Ollama','OpenAI APIs','Whisper']},
 {id:'commerce',label:'Commerce',title:'WordPress & commerce systems',kind:'market',icon:'▦',description:'Engineering custom CMS plugins, WooCommerce integrations, PrestaShop workflows, and e-commerce experiences spanning payments, fulfillment, and business systems.',tags:['WordPress','WooCommerce','PrestaShop','PHP','REST APIs','CRM integrations']}
];
export const career=[
 {id:'origin',label:'2012–2015',title:'Early engineering',kind:'workstation',icon:'⌘',description:'Web development, local networking, hardware interfaces, and foundational software engineering.',tags:['PHP','HTML','JavaScript','Networking'],jobs:[14,15,13]},
 {id:'web',label:'2016–2018',title:'Web platforms & leadership',kind:'code',icon:'{ }',description:'Developing backend platforms, leading web teams, designing APIs, and configuring infrastructure.',tags:['Laravel','WordPress','MySQL','Linux'],jobs:[12,9,10,11,6]},
 {id:'remote',label:'2018–2021',title:'Distributed engineering',kind:'server',icon:'▥',description:'Remote development and production support, API engineering, real-estate systems, CRM integrations, and distributed collaboration.',tags:['Node.js','WordPress','REST','CRM'],jobs:[8,7,5]},
 {id:'lead',label:'2023–2024',title:'Technical delivery & support',kind:'interface',icon:'▤',description:'Coordinating technical support and release readiness, managing issue triage, development tasks, and production workflows.',tags:['Technical leadership','Jira','Laravel'],jobs:[4]},
 {id:'data-era',label:'2024–2025',title:'Data, full-stack & applied AI',kind:'pipeline',icon:'⇄',description:'Tourism systems, blockchain backend work, data infrastructure, distributed processing, and automation.',tags:['NiFi','Doris','Python','n8n','AI'],jobs:[1,2,3]},
 {id:'current',label:'2026',title:'Senior full-stack development',kind:'neural',icon:'✳',description:'Senior Full-Stack / WordPress Developer at IranBroker.',tags:['Full-stack','WordPress'],jobs:[0]}
].map(x=>({...x,href:'#job-'+x.jobs[0],action:'View professional record'}));
export const contacts=[
 {id:'email',label:'Email',title:'Email Shahin',kind:'signal',icon:'@',description:'For opportunities, collaborations, or technical discussions.',tags:['ildrm@hotmail.com'],href:'mailto:ildrm@hotmail.com',action:'Send email'},
 {id:'github',label:'GitHub',title:'Open-source work',kind:'code',icon:'{ }',description:'Explore repositories, source code, engineering experiments, and project documentation.',tags:['github.com/ildrm'],href:'https://github.com/ildrm',action:'Open GitHub'},
 {id:'linkedin',label:'LinkedIn',title:'Connect professionally',kind:'network',icon:'in',description:'Connect with me on LinkedIn for engineering roles, professional discussions, and collaboration.',tags:['linkedin.com/in/ildrm'],href:'https://www.linkedin.com/in/ildrm/',action:'Open LinkedIn'},
 {id:'phone',label:'Phone',title:'Call or text',kind:'signal',icon:'☎',description:'Reach me using my direct mobile number.',tags:['+98 915 109 2841'],href:'tel:+989151092841',action:'Call Shahin'}
];

export const levels={
 home:{title:'Nexus Concourse',short:'Home',subtitle:'The engineering district',description:'Choose a destination to explore Shahin’s work.',nodes:[
 {id:'skills',label:'Expertise',title:'Systems Lab',kind:'portal',destination:'skills',description:'Explore the technology stack.'},
 {id:'projects',label:'Projects',title:'Project Foundry',kind:'portal',destination:'projects',description:'Inspect real open-source software.'},
 {id:'experience',label:'Experience',title:'Career Archive',kind:'portal',destination:'experience',description:'Follow the professional journey.'},
 {id:'contact',label:'Contact',title:'Comms Tower',kind:'portal',destination:'contact',description:'Establish a direct connection.'}]},
 skills:{title:'Systems Lab',short:'Expertise',subtitle:'Engineering capabilities',description:'Inspect a workstation to discover the technologies it represents.',nodes:skills},
 projects:{title:'Project Foundry',short:'Projects',subtitle:'Open-source engineering',description:'Walk the gallery, or find any project in the directory.',nodes:[],sectors:[]},
 experience:{title:'Career Archive',short:'Experience',subtitle:'Professional journey since 2012',description:'Follow the corridor of milestones through the years.',nodes:[...career,{id:'education',label:'Education',title:'Education & publications',kind:'workstation',description:'Academic background and technical publications.'}]},
 contact:{title:'Comms Tower',short:'Contact',subtitle:'Connect with Shahin',description:'Choose a communication terminal to get in touch.',nodes:contacts}
};

// Purpose-built laboratories: each object has a subject, a physical model and an inspection target.
const node=(id,label,kind,description,tags=[],related=[])=>({id,label,title:label,kind,description,tags,related});
const rooms={
 devops:{title:'Operations Deck',short:'DevOps',subtitle:'Infrastructure and delivery',description:'Follow a service from build to deployment and production.',theme:'rack',nodes:[
 node('linux','Linux server','server','Linux server administration, web services, resource management and production operations.',['Linux','Ubuntu','Debian','CentOS','NGINX']),
 node('containers','Container bay','storage','Package applications and their dependencies into reproducible environments.',['Docker','Docker Compose','Linux']),
 node('delivery','Release pipeline','pipeline','Continuous integration, automated checks and staged releases.',['Git','Jenkins','CI/CD']),
 node('observability','Operations console','workstation','Investigate application errors, service health and production reliability.',['Monitoring','Logging','NGINX']),
 node('security','Security checkpoint','shield','Authentication, access control and careful handling of services and credentials.',['Authentication','TLS','API security'])]},
 data:{title:'Data Refinery',short:'Data',subtitle:'Data engineering and databases',description:'Trace collection, processing, storage and analytics.',theme:'flow',nodes:[
 node('collect','Ingestion gateway','signal','Collect and integrate data from APIs, files and operational systems.',['Apache NiFi','APIs','Python']),
 node('process','Transformation reactor','pipeline','Build repeatable ETL and data processing workflows.',['NiFi','Flink','Python','Java']),
 node('relational','Relational storage','database','Model transactional data, index queries and optimize relational workloads.',['MySQL','PostgreSQL','SQL Server']),
 node('analytics','Analytics warehouse','database','Design analytical workloads and support reporting and decision-making.',['Apache Doris','BigQuery','Superset']),
 node('cache','Fast access layer','storage','Use in-memory and document databases for different access patterns.',['Redis','MongoDB']),
 node('dashboard','Insights station','interface','Connect analytical datasets to dashboards and decisions.',['Superset','SQL','Data visualization'])]},
 ai:{title:'Intelligence Lab',short:'AI',subtitle:'Applied AI and automation',description:'Inspect the stages of a grounded AI workflow.',theme:'ring',nodes:[
 node('models','Model core','neural','Integrate language models into software products and automated systems.',['Python','LLMs','OpenAI APIs','Ollama']),
 node('retrieval','Retrieval index','database','Retrieve relevant context and ground responses in documents.',['RAG','Embeddings','Vector search'],['atlas-rag-as-service']),
 node('agents','Automation network','network','Connect tools and services through structured workflows.',['n8n','APIs','Automation']),
 node('speech','Speech station','signal','Transcription and practical multimedia integration.',['Whisper','Python']),
 node('evaluation','Evaluation console','workstation','Evaluate model responses, retrieval relevance and workflow quality.',['Testing','Evaluation','RAG'])]},
 architecture:{title:'Architecture Studio',short:'Architecture',subtitle:'Software systems and integrations',description:'Explore the layers of a practical software architecture.',theme:'studio',nodes:[
 node('frontend','Interface layer','interface','Accessible product interfaces and modern component-driven applications.',['React','Next.js','TypeScript']),
 node('backend','Service layer','code','Develop maintainable backend services and business logic.',['PHP','Laravel','NestJS','Node.js']),
 node('integration','Integration bus','network','Connect systems through APIs, events and business workflows.',['REST','GraphQL','CRM','ERP']),
 node('persistence','Data layer','database','Design data structures, constraints and reliable persistence.',['MySQL','PostgreSQL','Redis']),
 node('commerce','Commerce ecosystem','market','Build WordPress, WooCommerce and PrestaShop integrations around business requirements.',['WordPress','WooCommerce','PrestaShop'])]},
 library:{title:'Knowledge Vault',short:'Library',subtitle:'Learning and technical knowledge',description:'Explore academic background, publications and engineering resources.',theme:'vault',nodes:[
 node('academic','Academic archive','document','Education and formal academic background.',['Education']),
 node('publications','Publications','document','Technical and research publications from the professional profile.',['Research','Writing']),
 node('engineering','Engineering reference','workstation','Explore engineering concepts by visiting the Systems Lab and Architecture Studio.',['Architecture','Software engineering']),
 node('open-source','Open-source reference','code','Browse public repositories, documentation and practical examples.',['GitHub','Open source'])]},
 innovation:{title:'Innovation Hangar',short:'Innovation',subtitle:'Prototypes and engineering ideas',description:'Explore experiments in software, automation and applied research.',theme:'hangar',nodes:[
 node('rag-prototype','RAG service','neural','Explore the public repository for a retrieval-augmented service.',['AI','Search','RAG'],['atlas-rag-as-service']),
 node('commerce-prototype','Commerce automation','market','Explore payment and shipping integration projects and their engineering challenges.',['Payments','Shipping','WooCommerce'],['woocommerce-iranian-payment-gateways','iranian-shipping-woocommerce-services']),
 node('media-prototype','Media systems','camera','Explore experiments in media workflows and visual processing.',['Media','Python','Automation'],['apertureflow']),
 node('data-prototype','Data tools','database','Explore software for handling analytical data and specialized date operations.',['Data','Apache Doris'],['doris-jalali-date']),
 node('prototype-terminal','Experiment terminal','workstation','Try local examples in the interactive project demos. Discover a hidden terminal in this district.',['Prototyping','Testing'])]}
};
Object.assign(levels,rooms);
const portals=['projects','skills','devops','data','ai','architecture','experience','library','innovation','contact'];
levels.home.nodes=portals.map(id=>({id,label:levels[id].short,title:levels[id].title,kind:'portal',destination:id,description:levels[id].description}));
levels.home.nodes.push(node('profile','Meet Shahin Ilderemi','portrait','Shahin Ilderemi — senior software engineer and technical lead. Explore software engineering, data, integrations and technical delivery.',['Software engineering','Technical leadership','Remote collaboration']));
