/*
# Seed mentor directory

1. Data
- Inserts 12 sample mentor profiles into `mentors` with explicit uuids (stable across rebuilds via hardcoded ids).
- Uses invented mentor names (not real people) with realistic expertise areas, so no availability or affiliation is falsely attributed to a real person.

2. Security
- No policy changes; table policies from the previous migration apply.
- Idempotent: ON CONFLICT (id) DO NOTHING.
*/

INSERT INTO mentors (id, name, title, institution, fields, expertise, bio, session_format, availability, accent, contact_hint) VALUES
('11111111-1111-4111-8111-000000000001', 'Dr. Elena Vasquez', 'Associate Professor', 'State University — Molecular Biology',
 ARRAY['Biology','Genetics','Bioinformatics'],
 'CRISPR assay design, wet-lab mentorship, science-fair project scoping',
 'I run a molecular genetics lab and have mentored 20+ high school and undergraduate researchers. I especially help students turn a broad curiosity into a testable question, then design an experiment doable with school or community-lab equipment.',
 'Virtual 1:1, 45 min', 'Open — 2 slots this month', 'blue', 'Through OPEN request'),
('11111111-1111-4111-8111-000000000002', 'Dr. Marcus Chen', 'Research Scientist', 'National Robotics Institute',
 ARRAY['Robotics','Computer science','Engineering'],
 'Robotics competitions, controls and embedded systems, first papers in CS',
 'Former FIRST mentor and current robotics researcher. I coach teams through build-season strategy and help individual students write up robotics work for journals and competitions.',
 'Virtual 1:1, 30 min', 'Open — responds within a week', 'teal', 'Through OPEN request'),
('11111111-1111-4111-8111-000000000003', 'Prof. Amara Okafor', 'Professor of Statistics', 'Metro University — Data Science',
 ARRAY['Data science','Math','Social science'],
 'Study design, statistical correctness, avoiding p-hacking traps',
 'I review a lot of student papers where the analysis outruns the design. Bring me your research question and I will help you pick a defensible sample, test, and uncertainty story before you collect a single data point.',
 'Virtual 1:1, 45 min', 'Waitlist (about 3 weeks)', 'rose', 'Through OPEN request'),
('11111111-1111-4111-8111-000000000004', 'Dr. Sofia Lindqvist', 'Senior Researcher', 'Institute for Marine Ecology',
 ARRAY['Marine biology','Environmental','Ecology'],
 'Field-study design, citizen-science projects, environmental competitions',
 'My field work runs on student volunteers and student questions. I advise on reef, tide-pool, and watershed projects, from Zooniverse-based data studies to full field seasons.',
 'Group session (up to 5 students)', 'Open — monthly group calls', 'green', 'Through OPEN request'),
('11111111-1111-4111-8111-000000000005', 'Dr. James Whitfield', 'Astrophysicist', 'Ridgeview Observatory',
 ARRAY['Astronomy','Physics'],
 'Asteroid photometry, telescope data pipelines, olympiad physics prep',
 'I help students get hands-on with real survey data — light curves, orbital fits, and the writing that turns measurements into a paper. No telescope required; everything can run on a laptop.',
 'Virtual 1:1, 45 min', 'Open — evenings', 'slate', 'Through OPEN request'),
('11111111-1111-4111-8111-000000000006', 'Prof. Naomi Feldman', 'Associate Professor', 'City College — History Department',
 ARRAY['History','Humanities','Social science'],
 'Archival research, historical writing, The Concord Review submissions',
 'I have read hundreds of student history essays. I help students find primary sources, build an argument that is actually about evidence, and shape a submission-quality paper.',
 'Virtual 1:1, 30 min', 'Open — flexible', 'amber', 'Through OPEN request'),
('11111111-1111-4111-8111-000000000007', 'Dr. Priya Raman', 'Computational Biologist', 'Coastal University — Bioinformatics',
 ARRAY['Bioinformatics','Computer science','Biology'],
 'Genome annotation, Python for biology, research-code best practices',
 'Half my lab is code. I mentor students who want to do real biology on a laptop: sequence analysis, structure prediction, and reproducible notebooks, with an eye toward publishable contributions.',
 'Virtual 1:1, 45 min', 'Open — 1 slot this month', 'blue', 'Through OPEN request'),
('11111111-1111-4111-8111-000000000008', 'Dr. Thomas Adeyemi', 'Clinical Psychologist', 'Lakeside University — Psychology',
 ARRAY['Psychology','Neuroscience','Social science'],
 'Survey methodology, ethics-board basics, cognitive science reading groups',
 'Human-subjects work trips up even strong students on ethics and design. I walk students through informed consent, validated instruments, and how to run a clean small-scale study.',
 'Virtual 1:1, 30 min', 'Waitlist (about 2 weeks)', 'teal', 'Through OPEN request'),
('11111111-1111-4111-8111-000000000009', 'Dr. Hannah Kim', 'Materials Scientist', 'Tech Institute — Chemistry',
 ARRAY['Chemistry','Materials','Engineering'],
 'Lab safety culture, polymer experiments, ISEF-level poster design',
 'I judge at regional science fairs and see what separates good posters from great ones. I advise on experimental design and on presenting results clearly, whether on a poster or in a paper.',
 'Group session (up to 4 students)', 'Open — weekend sessions', 'rose', 'Through OPEN request'),
('11111111-1111-4111-8111-000000000010', 'Prof. David Okonkwo', 'Professor of Economics', 'Heartland University',
 ARRAY['Economics','Data science','Policy'],
 'Causal thinking, clean data sources, policy-paper structure',
 'Most student economics papers confuse correlation with a research design. I help students find credible questions, public datasets, and simple honest methods.',
 'Virtual 1:1, 45 min', 'Open — next month', 'slate', 'Through OPEN request'),
('11111111-1111-4111-8111-000000000011', 'Dr. Lucia Moreno', 'Research Scientist', 'Coastal University — Quantum Lab',
 ARRAY['Physics','Computer science'],
 'Quantum computing basics, Qiskit projects, science communication',
 'Quantum is approachable with the right on-ramp. I mentor students through simulator-first projects and help them present the physics without the hype.',
 'Virtual 1:1, 30 min', 'Open — 3 slots', 'green', 'Through OPEN request'),
('11111111-1111-4111-8111-000000000012', 'Dr. Samuel Tesfaye', 'Physician-Researcher', 'University Medical Center',
 ARRAY['Medicine','Biology','Neuroscience'],
 'Pre-med research pathways, literature reviews, clinical data basics',
 'Students ask me how to get into health research responsibly: start with literature reviews and public health datasets, learn the vocabulary of clinical studies, and respect patient privacy at every step.',
 'Group session (up to 6 students)', 'Open — biweekly group calls', 'amber', 'Through OPEN request')
ON CONFLICT (id) DO NOTHING;
