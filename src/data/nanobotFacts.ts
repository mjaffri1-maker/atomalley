import { NanobotFact, ScaleInsight } from '../types/game';

/**
 * Verified educational facts triggered whenever the player collects a 3D Nanobot on the track.
 * Every fact highlights an authentic nanotechnology principle or real-world nanobiotechnology application.
 */
export const NANOBOT_FACTS: NanobotFact[] = [
  {
    id: 'nb-lnp',
    botName: 'LNP-Courier',
    category: 'mRNA Therapeutics',
    realWorldApp: 'mRNA COVID-19 Vaccines',
    scale: '60–100 nm',
    fact: 'Ionizable lipid nanoparticles protect fragile mRNA strands from blood enzymes and trigger safe release inside human cells after uptake.',
  },
  {
    id: 'nb-doxil',
    botName: 'Liposome-Shuttle',
    category: 'Nanomedicine',
    realWorldApp: 'Doxil Liposomal Chemotherapy',
    scale: '~85 nm',
    fact: 'Approved in 1995, PEGylated liposomal doxorubicin was the first FDA-approved nanomedicine, cutting heart toxicity while concentrating drugs in tumors.',
  },
  {
    id: 'nb-nanopore',
    botName: 'Pore-Reader',
    category: 'Genomic Diagnostics',
    realWorldApp: 'Handheld DNA Sequencers',
    scale: '1.5 nm pore',
    fact: 'Nanopore sequencers thread single DNA molecules through a protein pore just 1.5 nm wide, decoding A, T, C, and G bases from tiny electrical current dips.',
  },
  {
    id: 'nb-gold-lfa',
    botName: 'Plasmon-Red',
    category: 'Point-of-Care Biosensors',
    realWorldApp: 'Rapid Antigen & Pregnancy Tests',
    scale: '20–40 nm',
    fact: 'Although bulk gold is yellow, 40 nm gold nanoparticles absorb green-blue light through surface plasmon resonance—creating the bright red line on rapid test strips.',
  },
  {
    id: 'nb-origami',
    botName: 'Origami-Folder',
    category: 'DNA Nanotechnology',
    realWorldApp: 'Programmable Drug Nanocages',
    scale: '30–90 nm',
    fact: 'DNA origami folds a long single-stranded viral DNA scaffold with ~200 short staple strands into custom 3D boxes that open only when sensing target tumor proteins.',
  },
  {
    id: 'nb-qd',
    botName: 'Quantum-Tracer',
    category: 'Cellular Bioimaging',
    realWorldApp: 'Multicolor Live-Cell Tracking',
    scale: '2–10 nm',
    fact: 'Quantum dots emit pure light whose color shifts from blue to red purely by changing crystal diameter—a Nobel Prize-winning effect called quantum confinement.',
  },
  {
    id: 'nb-spion',
    botName: 'SPION-Scout',
    category: 'Medical Imaging',
    realWorldApp: 'Magnetic MRI Contrast Agents',
    scale: '5–30 nm',
    fact: 'Superparamagnetic iron oxide nanoparticles sharpen MRI tumor scans but lose magnetism the instant the scanner turns off, preventing blood vessel clumping.',
  },
  {
    id: 'nb-crispr',
    botName: 'CRISPR-Carrier',
    category: 'Gene Editing',
    realWorldApp: 'In Vivo Liver Gene Therapy',
    scale: '~80 nm',
    fact: 'Non-viral lipid nanoparticles can co-deliver Cas9 mRNA and guide RNA straight to liver cells, enabling precise single-dose gene editing in clinical trials.',
  },
  {
    id: 'nb-nanofiber',
    botName: 'Matrix-Weaver',
    category: 'Tissue Engineering',
    realWorldApp: 'Electrospun Skin & Nerve Scaffolds',
    scale: '50–500 nm',
    fact: 'Electrospun polymer nanofibers closely match natural collagen fibrils, giving regenerating stem cells physical tracks to bridge nerve and wound gaps.',
  },
  {
    id: 'nb-goldshell',
    botName: 'Thermo-Shell',
    category: 'Photothermal Oncology',
    realWorldApp: 'Near-Infrared Tumor Ablation',
    scale: '120–150 nm',
    fact: 'Silica-core gold nanoshells absorb harmless near-infrared light that penetrates tissue deeply, converting it into localized heat to destroy tumor cells.',
  },
  {
    id: 'nb-silver',
    botName: 'Ag-Guardian',
    category: 'Antimicrobial Nanomaterials',
    realWorldApp: 'Antimicrobial Surgical Dressings',
    scale: '10–50 nm',
    fact: 'Silver nanoparticles have an enormous surface-area-to-volume ratio, slowly releasing Ag+ ions that disrupt bacterial membranes and prevent catheter biofilms.',
  },
  {
    id: 'nb-plga',
    botName: 'PLGA-Timer',
    category: 'Controlled Drug Release',
    realWorldApp: 'Long-Acting Biodegradable Implants',
    scale: '80–250 nm',
    fact: 'FDA-approved PLGA nanoparticles break down harmlessly into lactic and glycolic acid over weeks, steadily releasing medication without surgical removal.',
  },
  {
    id: 'nb-hydroxy',
    botName: 'Bone-Builder',
    category: 'Bioceramic Nanomaterials',
    realWorldApp: 'Orthopedic & Enamel Repair',
    scale: '20–60 nm',
    fact: 'Human bone is a natural nanocomposite of collagen fibers and hydroxyapatite nanocrystals; synthetic nano-hydroxyapatite speeds implant bonding and remineralizes enamel.',
  },
  {
    id: 'nb-aptamer',
    botName: 'Aptamer-Lock',
    category: 'Molecular Recognition',
    realWorldApp: 'Handheld Biomarker Sensors',
    scale: '2–5 nm',
    fact: 'Aptamers are synthetic single-stranded DNA or RNA loops that fold into 3D pockets, acting as heat-stable "chemical antibodies" on reusable biosensors.',
  },
  {
    id: 'nb-cnt',
    botName: 'Nano-Transistor',
    category: 'Nanoelectronics',
    realWorldApp: 'Ultra-Sensitive Protein Biosensors',
    scale: '1–2 nm wide',
    fact: 'Because every carbon atom in a single-walled carbon nanotube lies on its outer surface, a single binding biomarker molecule measurably changes its electrical current.',
  },
  {
    id: 'nb-sers',
    botName: 'Raman-Spark',
    category: 'Single-Molecule Diagnostics',
    realWorldApp: 'SERS Pathogen Fingerprinting',
    scale: '1–5 nm gaps',
    fact: 'Tiny 1–5 nm gaps between metallic nanoparticles amplify laser Raman signals by over a million times, letting clinicians fingerprint trace disease molecules.',
  },
];

/**
 * Educational scale explanations displayed in the visual overlay while the Size-Scale ability is active.
 */
export const SIZE_SCALE_INSIGHTS: ScaleInsight[] = [
  {
    id: 'scale-cell-pore',
    title: 'Crossing Biological Barriers',
    targetScale: '80 nm (Nanoscale)',
    comparison: '1,000× narrower than a human hair',
    explanation:
      'Macroscopic objects are blocked by cell walls and vessel linings. At 10–100 nm, nanocarriers slip through microscopic fenestrations and enter cells via endocytosis.',
  },
  {
    id: 'scale-epr',
    title: 'Tumor Fenestration Advantage',
    targetScale: '50–150 nm Window',
    comparison: 'Fits tumor vessel gaps, spares healthy tight junctions',
    explanation:
      'Healthy blood vessels have tight ~5 nm junctions, while rapidly growing tumor vessels develop 100–400 nm gaps—letting nanoscale drugs accumulate selectively inside tumors.',
  },
  {
    id: 'scale-biomolecules',
    title: 'Matching Life’s Machinery',
    targetScale: '2–100 nm Bio-Scale',
    comparison: 'DNA = 2 nm · Proteins = 5–15 nm · Viruses = 30–120 nm',
    explanation:
      'Nanobiotechnology works because engineered nanomaterials match the exact physical scale of DNA helices, enzymes, membrane channels, and cell receptors.',
  },
  {
    id: 'scale-surface-ratio',
    title: 'Surface-Area Explosion',
    targetScale: 'High SA / Volume',
    comparison: 'Shrinking 10× multiplies surface-to-volume ratio by 10×',
    explanation:
      'At the nanoscale, a huge fraction of atoms sit on the outer surface—maximizing sites for targeting antibodies, stealth PEG chains, and rapid biosensor binding.',
  },
];
