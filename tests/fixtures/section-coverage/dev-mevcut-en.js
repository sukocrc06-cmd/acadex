'use strict';
const { D, R, C } = require('./_yardim.js');
const Z = 'zorunlu_bolum';
module.exports = [
 C('M-EN-01', 'mevcut', 'chemistry', 'en', 'Water treatment', 'Explain water purification and distribution networks.', [
   D('Purifying Drinking Water', 'Coagulation and sedimentation remove suspended particles from raw water | Sand filtration and chlorination then reduce pathogens before supply | Regular sampling confirms that the treated water meets quality limits'),
   D('Pipes, Pumps and Storage', 'Distribution networks use looped pipes to keep pressure stable across districts | Pumping stations lift water to elevated reservoirs | Leak detection programmes reduce losses in ageing mains')],
   [R('water purification', 'water purification', Z, 'SATISFIED'), R('distribution networks', 'distribution networks', Z, 'SATISFIED')]),
 C('M-EN-02', 'mevcut', 'biology', 'en', 'Vaccines and public health', 'Describe vaccination programmes and cold chain logistics.', [
   D('Vaccine Programmes in Practice', 'National schedules specify which vaccines children receive and at what age | Coverage targets are monitored through registries and surveys | Catch-up campaigns reach populations that missed earlier doses'),
   D('Keeping Vaccines Cold', 'Cold chain logistics hold vaccines between two and eight degrees from factory to clinic | Temperature loggers flag excursions during transport | Refrigerated storage at every stage prevents loss of potency')],
   [R('vaccination programmes', 'vaccination programmes', Z, 'SATISFIED'), R('cold chain logistics', 'cold chain logistics', Z, 'SATISFIED')]),
 C('M-EN-03', 'mevcut', 'linguistics', 'en', 'Child language', 'Cover language acquisition and bilingual development.', [
   D('How Children Acquire Language', 'Babbling begins around six months and leads to first words by the end of year one | Caregiver speech provides rich input that supports vocabulary growth | The critical period hypothesis links timing to eventual proficiency'),
   D('Growing Up Bilingual', 'Children exposed to two languages build separate yet connected linguistic systems | Code switching is a normal sign of bilingual competence | Bilingual education programmes balance instruction between both languages')],
   [R('language acquisition', 'language acquisition', Z, 'SATISFIED'), R('bilingual development', 'bilingual development', Z, 'SATISFIED')]),
 C('M-EN-04', 'mevcut', 'maritime', 'en', 'Ship operations', 'Present navigation systems and port procedures.', [
   D('Navigating Ships Safely', 'Radar and electronic charts show traffic and hazards around the vessel | GPS receivers provide continuous position fixes | Watchkeepers cross check instruments with visual bearings'),
   D('Entering and Leaving Port', 'Pilots board incoming ships to guide them through restricted channels | Tugs assist berthing alongside the quay | Customs and health clearance are completed before cargo operations start')],
   [R('navigation systems', 'navigation systems', Z, 'SATISFIED'), R('port procedures', 'port procedures', Z, 'SATISFIED')]),
 C('M-EN-05', 'mevcut', 'engineering', 'en', 'Wind power', 'Discuss turbine design and maintenance strategies.', [
   D('Designing Wind Turbines', 'Blade profiles are shaped to maximise lift at the expected wind speeds | Tower height balances stronger winds against structural cost | Generators and gearboxes are sized to match rotor torque'),
   D('Maintaining Turbines', 'Condition monitoring detects bearing wear before failure occurs | Scheduled inspections cover blades towers and electrical systems | Predictive maintenance lowers downtime and repair expenses')],
   [R('turbine design', 'turbine design', Z, 'SATISFIED'), R('maintenance strategies', 'maintenance strategies', Z, 'SATISFIED')]),
 C('M-EN-06', 'mevcut', 'computing', 'en', 'Cloud services', 'Explain cloud storage and backup strategy.', [
   D('Storing Data in the Cloud', 'Object stores keep files as objects with metadata and unique identifiers | Replication across zones protects against facility failure | Lifecycle policies move cold data to cheaper tiers'),
   D('Backup Approaches', 'Full backups copy everything while incremental backups copy only changes | The three two one rule keeps copies on separate media and sites | Restore tests verify that backups can really be recovered')],
   [R('cloud storage', 'cloud storage', Z, 'SATISFIED'), R('backup strategy', 'backup strategy', Z, 'SATISFIED')]),
 C('M-EN-07', 'mevcut', 'economics', 'en', 'Labour markets', 'Describe unemployment types and minimum wage policy.', [
   D('Kinds of Unemployment', 'Frictional unemployment arises while workers move between jobs | Structural unemployment results from skill mismatches with available vacancies | Cyclical unemployment follows downturns in aggregate demand'),
   D('Wage Floors', 'A statutory wage floor sets the lowest legal hourly pay | Studies disagree on how large employment effects really are | Regional cost of living differences complicate a single national level')],
   [R('unemployment types', 'unemployment types', Z, 'SATISFIED'), R('minimum wage policy', 'minimum wage policy', Z, 'SATISFIED')]),
 C('M-EN-08', 'mevcut', 'medicine', 'en', 'Cardiology basics', 'Cover hypertension management and heart failure.', [
   D('Managing High Blood Pressure', 'Lifestyle changes such as reduced salt intake lower blood pressure | First line drugs include thiazide diuretics and ACE inhibitors | Home monitoring helps confirm diagnosis and track treatment response'),
   D('Failing Hearts', 'Heart failure means the heart cannot pump enough blood for the needs of the body | Symptoms include breathlessness fatigue and swollen ankles | Treatment combines medication device therapy and careful fluid control')],
   [R('hypertension management', 'hypertension management', Z, 'SATISFIED'), R('heart failure', 'heart failure', Z, 'SATISFIED')]),
 C('M-EN-09', 'mevcut', 'law', 'en', 'Contract law', 'Explain offer and acceptance and remedies for breach.', [
   D('Forming an Agreement', 'An offer is a definite promise to be bound on specific terms | Acceptance must mirror the offer and be communicated to the offeror | Consideration gives the bargain its legal force'),
   D('When a Promise Is Broken', 'Damages aim to put the innocent party in the position they would have enjoyed | Specific performance is available where money is inadequate | Termination is allowed after a repudiatory breach')],
   [R('offer and acceptance', 'offer and acceptance', Z, 'SATISFIED'), R('remedies for breach', 'remedies for breach', Z, 'SATISFIED')]),
 C('M-EN-10', 'mevcut', 'psychology', 'en', 'Memory', 'Present short term memory and forgetting theories.', [
   D('Short Term Memory Capacity', 'Miller proposed a limit of about seven items plus or minus two | Chunking increases how much information can be held | Rehearsal maintains information in the phonological loop'),
   D('Why We Forget', 'Decay theory suggests traces fade with time without use | Interference occurs when similar memories compete during retrieval | Cue dependent forgetting explains failures that recover with the right prompt')],
   [R('short term memory', 'short term memory', Z, 'SATISFIED'), R('forgetting theories', 'forgetting theories', Z, 'SATISFIED')]),
 C('M-EN-11', 'mevcut', 'history', 'en', 'Industrial Revolution', 'Explain urbanisation and child labour.', [
   D('Growth of Industrial Cities', 'Factories drew rural workers into rapidly expanding towns | Housing was overcrowded and sanitation lagged behind population growth | Cities such as Manchester became symbols of industrial change'),
   D('Children in the Mills', 'Young children worked long hours in textile mills and mines | Factory acts gradually limited hours and set minimum ages | Reformers publicised conditions through reports and novels')],
   [R('urbanisation', 'urbanisation', Z, 'SATISFIED'), R('child labour', 'child labour', Z, 'SATISFIED')]),
 C('M-EN-12', 'mevcut', 'environment', 'en', 'Waste management', 'Describe recycling systems and landfill impacts.', [
   D('Recycling Processes', 'Households separate paper glass and plastics for collection | Material recovery facilities sort and bale the streams | Markets for recycled content determine whether the loop works'),
   D('Landfill Consequences', 'Decomposing waste produces methane that must be captured | Leachate can contaminate groundwater if liners fail | Land use and odour affect nearby communities')],
   [R('recycling systems', 'recycling systems', Z, 'SATISFIED'), R('landfill impacts', 'landfill impacts', Z, 'SATISFIED')]),
 C('M-EN-13', 'mevcut', 'education', 'en', 'Assessment', 'Cover formative assessment and standardised testing.', [
   D('Assessing During Learning', 'Formative tasks give teachers and students ongoing feedback | Low stakes quizzes reveal misunderstandings early | Feedback is most effective when it is specific and timely'),
   D('Large Scale Tests', 'Standardised tests use common questions and scoring rules for comparability | Critics point to narrowing of the curriculum | Reliability and validity evidence should accompany every score report')],
   [R('formative assessment', 'formative assessment', Z, 'SATISFIED'), R('standardised testing', 'standardised testing', Z, 'SATISFIED')]),
 C('M-EN-14', 'mevcut', 'physics', 'en', 'Optics', 'Explain refraction and total internal reflection.', [
   D('Light Bending at Boundaries', 'Light changes direction when it passes between media of different density | Snell law relates the angles to the refractive indices | Lenses rely on this bending to focus rays'),
   D('Trapped Light', 'Beyond the critical angle all light reflects back into the denser medium | Optical fibres use this effect to carry signals over long distances | Prisms in binoculars reflect light without silvering')],
   [R('refraction', 'refraction', Z, 'SATISFIED'), R('total internal reflection', 'total internal reflection', Z, 'SATISFIED')]),
 C('M-EN-15', 'mevcut', 'business', 'en', 'Marketing', 'Cover market segmentation and brand positioning.', [
   D('Segmenting Markets', 'Firms divide customers by demographics behaviour and needs | Clear segments allow tailored products and messages | Overly narrow segments can be too small to serve profitably'),
   D('Positioning the Brand', 'Positioning defines the place a brand holds in customer minds | Perceptual maps compare competitors on key attributes | Consistent communication reinforces the chosen position')],
   [R('market segmentation', 'market segmentation', Z, 'SATISFIED'), R('brand positioning', 'brand positioning', Z, 'SATISFIED')]),
 C('M-EN-16', 'mevcut', 'security', 'en', 'Cybersecurity', 'Explain encryption methods and phishing defences.', [
   D('Encrypting Information', 'Symmetric ciphers use one shared key and run fast on large data | Asymmetric schemes use public and private key pairs | Key management is usually the weakest part of a deployment'),
   D('Defending Against Phishing', 'Training teaches staff to recognise suspicious senders and links | Email filters block known malicious messages | Multi factor login limits damage when passwords are stolen')],
   [R('encryption methods', 'encryption methods', Z, 'SATISFIED'), R('phishing defences', 'phishing defences', Z, 'SATISFIED')]),
 C('M-EN-17', 'mevcut', 'agriculture', 'en', 'Sustainable farming', 'Present crop rotation and irrigation efficiency.', [
   D('Rotating Crops', 'Alternating legumes with cereals restores soil nitrogen | Rotation breaks pest and disease cycles | Diverse sequences improve long term yield stability'),
   D('Using Water Wisely', 'Drip systems deliver water directly to roots and cut evaporation | Soil moisture sensors guide the timing of irrigation | Scheduling by crop stage avoids wasteful over watering')],
   [R('crop rotation', 'crop rotation', Z, 'SATISFIED'), R('irrigation efficiency', 'irrigation efficiency', Z, 'SATISFIED')]),
 C('M-EN-18', 'mevcut', 'sociology', 'en', 'Social networks', 'Discuss online communities and misinformation.', [
   D('Communities on the Web', 'Forums and groups let people with shared interests find each other | Moderation norms shape how members behave | Online ties can complement offline relationships'),
   D('False Information Online', 'Misinformation spreads quickly because emotional posts attract attention | Fact checking and platform labels slow its reach | Media literacy helps users judge the credibility of sources')],
   [R('online communities', 'online communities', Z, 'SATISFIED'), R('misinformation', 'misinformation', Z, 'SATISFIED')]),
 C('M-EN-19', 'mevcut', 'astronomy', 'en', 'The solar system', 'Describe planetary formation and the asteroid belt.', [
   D('How Planets Form', 'Dust grains in the early disc stuck together and grew into planetesimals | Gravity then gathered larger bodies into protoplanets | Gas giants captured thick envelopes beyond the frost line'),
   D('Rocky Leftovers', 'The asteroid belt lies between Mars and Jupiter | Jupiter gravity prevented the material from forming a planet | Meteorites that reach Earth sample these primitive bodies')],
   [R('planetary formation', 'planetary formation', Z, 'SATISFIED'), R('asteroid belt', 'asteroid belt', Z, 'SATISFIED')]),
 C('M-EN-20', 'mevcut', 'nutrition', 'en', 'Healthy eating', 'Explain macronutrients and food labelling.', [
   D('Carbohydrates Proteins and Fats', 'Macronutrients supply energy and building blocks for the body | Protein repairs tissue while fats support hormones and vitamins | Balanced intake depends on age activity and health'),
   D('Reading Food Labels', 'Labels list energy and nutrient content per serving | Ingredient lists are ordered by weight | Front of pack schemes help shoppers compare products quickly')],
   [R('macronutrients', 'macronutrients', Z, 'SATISFIED'), R('food labelling', 'food labelling', Z, 'SATISFIED')]),
];
