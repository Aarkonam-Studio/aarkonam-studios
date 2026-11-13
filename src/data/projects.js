export const projectCategories = ['ALL', 'Web Development', 'AI / AUTOMATION', 'SYSTEMS & SOFTWARE'];

export const projectsData = [
  {
    id: 'aarkonam-noir-portal',
    slug: 'aarkonam-noir-portal',
    title: 'Aarkonam Noir Creative Portal',
    category: 'Web Development',
    status: 'Production Ready',
    statusType: 'production',
    image: '/images/home-background.png',
    coverImage: '/images/home-background.png',
    shortDescription:
      'High-performance studio portal engineered in React 19, Vite, and Cloud Firestore with military-grade Emerald Noir design system and zero-dependency routing.',
    fullDescription:
      'The primary digital command station of Aarkonam Studios. Designed from first principles to reflect the Emerald Noir aesthetic, featuring sub-millisecond route transitions, cryptographically audited administrative terminals, RFC 5322 form validation, and strict Content-Security-Policy enforcement.',
    problemSolved:
      'Typical game studio websites are laden with heavy unoptimized video assets, bloated tracking scripts, and insecure administrative dashboards. This platform provides uncompromising visual luxury with 100% responsive fluid typography, robust RBAC authentication, and minimal bundle footprint.',
    features: [
      'Custom zero-dependency lightweight popstate client routing',
      '256-bit salted cryptographic operator authentication enclave',
      'Hardware-accelerated CSS3 custom grain and vignette shaders',
      'Strict Content-Security-Policy and HTTP security headers'
    ],
    techStack: ['React 19', 'Vite', 'Firebase', 'Web Cryptography API', 'CSS3 Shaders'],
    technologies: ['React 19', 'Vite', 'Firebase', 'Web Cryptography API', 'CSS3 Shaders'],
    scope: 'Production Web Architecture',
    metric: '100/100 Lighthouse Performance Index',
    externalUrl: 'https://aarkonamstudios.com',
    gallery: [
      '/images/home-background.png',
      '/images/studio-grand-archive.png'
    ]
  },
  {
    id: 'chronos-volumetric-pipeline',
    slug: 'chronos-volumetric-pipeline',
    title: 'Chronos Atmospheric Lighting',
    category: 'SYSTEMS & SOFTWARE',
    status: 'Research & Prototype',
    statusType: 'prototype',
    image: '/images/game-neo-aarkonam-dusk.jpg',
    coverImage: '/images/game-neo-aarkonam-dusk.jpg',
    shortDescription:
      'A real-time volumetric lighting pipeline engineered for cinematic atmosphere, god rays, and dynamic sky-scattering simulation.',
    fullDescription:
      'Chronos Atmospheric Lighting is a proprietary volumetric shading and lighting research pipeline built for next-generation real-time rendering. It fuses raymarched light shafts, physically-based atmospheric scattering, and temporal reprojection to deliver film-grade dusk and night ambience at interactive frame rates.',
    problemSolved:
      'Realistic volumetric atmosphere is historically costly. Chronos approximates participating-media transport through layered transmittance and analytic sun-shading, achieving cinematic light shafts without multi-bounce path tracing.',
    features: [
      'Raymarched volumetric god-ray shafts with temporal filtering',
      'Physically-based Rayleigh & Mie sky scattering model',
      'Dynamic day/dusk/night ambient traversal',
      'Direct compute-pass integration for WebGPU & Vulkan pipelines'
    ],
    techStack: ['WebGPU', 'Vulkan', 'HLSL', 'WGSL', 'Compute Shaders'],
    technologies: ['WebGPU', 'Vulkan', 'HLSL', 'WGSL', 'Compute Shaders'],
    scope: 'Core Graphics Research',
    metric: 'Sub-0.8ms Volumetric Pass',
    externalUrl: '',
    gallery: [
      '/images/game-neo-aarkonam-dusk.jpg'
    ]
  },
  {
    id: 'chronos-webgpu-inspector',
    slug: 'chronos-webgpu-inspector',
    title: 'Chronos WebGPU Scene Inspector',
    category: 'Web Development',
    status: 'Active Prototype',
    statusType: 'active',
    image: '/images/game-gothic-citadel.jpg',
    coverImage: '/images/game-gothic-citadel.jpg',
    shortDescription:
      'Browser-native real-time 3D shader and volumetric light inspection terminal running on modern WebGPU APIs with live WGSL compilation.',
    fullDescription:
      'Chronos WebGPU brings desktop-grade rendering diagnostic tools directly into the browser. Technical artists and graphics programmers can inspect compute passes, volumetric fog density, frustum slices, and stained-glass caustics without requiring local game engine installations.',
    problemSolved:
      'Evaluating experimental lighting passes with remote team members historically required distributing heavy multi-gigabyte build artifacts. Chronos enables instant web-based spatial review and live shader tweaking.',
    features: [
      'Interactive WebGPU compute shader compilation directly in-browser',
      'Temporal reprojection for noise-free volumetric shafts',
      'Real-time memory allocation profiling and GPU timestamp queries',
      'Direct copy-paste export of verified WGSL shader snippets'
    ],
    techStack: ['WebGPU', 'TypeScript', 'WGSL', 'Vite', 'Canvas 3D'],
    technologies: ['WebGPU', 'TypeScript', 'WGSL', 'Vite', 'Canvas 3D'],
    scope: 'Interactive Web Demonstration',
    metric: 'Native 60 FPS in Modern Chromium & WebKit',
    externalUrl: 'https://webgpu.github.io/webgpu-samples',
    gallery: [
      '/images/game-gothic-citadel.jpg'
    ]
  },
  {
    id: 'aarkonam-world-engine',
    slug: 'aarkonam-world-engine',
    title: 'Aarkonam World Engine',
    category: 'SYSTEMS & SOFTWARE',
    status: 'In Active Development',
    statusType: 'active',
    image: '/images/game-neo-aarkonam-dusk.jpg',
    coverImage: '/images/game-neo-aarkonam-dusk.jpg',
    shortDescription:
      'Proprietary procedural metropolis generation framework designed for massive urban density, seamless multi-tier transit networks, and environmental simulation.',
    fullDescription:
      'A deterministic procedural framework engineered for real-time open-world city generation. It dynamically synthesizes complex road networks, multi-tiered transit viaducts, building facade archetypes, and thousands of ambient crowd agents with microsecond-level CPU scheduling.',
    problemSolved:
      'Manually modeling expansive futuristic metropolises requires massive artistic teams and prohibitive storage budgets. This engine procedurally constructs vast, living urban environments from seed coordinates.',
    features: [
      'Procedural highway layout generation with continuous bezier flow',
      'High-throughput crowd and vehicle agent simulation',
      'Real-time day/dusk/night atmospheric light transitions',
      'Integrated spatial audio emitter mapping'
    ],
    techStack: ['WebGPU', 'Vulkan', 'C++', 'Custom Compute Shaders'],
    technologies: ['WebGPU', 'Vulkan', 'C++', 'Custom Compute Shaders'],
    scope: 'Core Technology Research',
    metric: '1.2M Concurrent Agent Vectors @ 60 FPS',
    externalUrl: '',
    gallery: [
      '/images/game-neo-aarkonam-dusk.jpg'
    ]
  },
  {
    id: 'sentinel-neural-framework',
    slug: 'sentinel-neural-framework',
    title: 'Sentinel: Neural Agent Framework',
    category: 'AI / AUTOMATION',
    status: 'Research & Prototype',
    statusType: 'prototype',
    image: '/images/studio-grand-archive.png',
    coverImage: '/images/studio-grand-archive.png',
    shortDescription:
      'Intelligent behavioral framework giving NPCs situational memory, contextual reasoning, and goal-oriented problem-solving.',
    fullDescription:
      'An applied neural decision framework designed to liberate virtual entities from predictable scripted behaviors. Uses low-latency vector embeddings for episodic memory combined with hierarchical utility theory for tactical goal selection.',
    problemSolved:
      'NPC behaviors in complex games typically deteriorate into repetitive state machines that break player immersion. Sentinel provides continuous situational awareness and persistent emotional memory.',
    features: [
      'Short-term situational memory buffer with vector lookup',
      'Autonomous hierarchy-of-needs behavioral solver',
      'Real-time emotional valence & tension modeling',
      'Seamless fallback to deterministic scripted behavior'
    ],
    techStack: ['ONNX Runtime', 'Python', 'Vector DB', 'C# Systems'],
    technologies: ['ONNX Runtime', 'Python', 'Vector DB', 'C# Systems'],
    scope: 'Applied AI Laboratory',
    metric: '< 4ms Decision Latency',
    externalUrl: '',
    gallery: [
      '/images/studio-grand-archive.png'
    ]
  },
  {
    id: 'vanguard-studio-network',
    slug: 'vanguard-studio-network',
    title: 'Nexus Studio Telemetry Hub',
    category: 'SYSTEMS & SOFTWARE',
    status: 'In Active Development',
    statusType: 'active',
    image: '/images/home-background.png',
    coverImage: '/images/home-background.png',
    shortDescription:
      'Distributed creative telemetry suite empowering distributed game developers to inspect build health, run automated playtests, and collaborate in real time.',
    fullDescription:
      'An encrypted multi-node coordination suite designed for geographically dispersed game studios. Handles real-time capture of frame-time variances, automated memory leak diagnosis, and continuous crash trace aggregation across development branches.',
    problemSolved:
      'Distributed development teams suffer from disjointed crash telemetry and time-consuming manual reproduction steps. Nexus unifies all operational telemetry into an encrypted real-time hub.',
    features: [
      'Zero-latency distributed asset review streams',
      'Automated build validation & crash trace reporting',
      'Cryptographically secure build distribution nodes',
      'Cross-platform telemetry dashboards'
    ],
    techStack: ['React', 'WebSockets', 'Go', 'Tailored Microservices'],
    technologies: ['React', 'WebSockets', 'Go', 'Tailored Microservices'],
    scope: 'Studio Production Infrastructure',
    metric: 'Sub-15ms Synchronization',
    externalUrl: '',
    gallery: [
      '/images/home-background.png'
    ]
  }
];
