import { db } from "./db.js";

/*
 * Syllabus follows the PRD's section 2: ATS 1 and ATS 2, four subjects each.
 * ATS 3 is not seeded until its subjects are confirmed against the ICAN
 * syllabus. Questions and notes are original, not copied from ICAN material.
 */
const SUBJECTS = [
  ["BAS", "Basic Accounting Processes and Systems", "ATS 1", 8],
  ["ECO", "Economics", "ATS 1", 7],
  ["LAW", "Business Law", "ATS 1", 7],
  ["COM", "Communication Skills", "ATS 1", 6],
  ["PFA", "Principles and Practice of Financial Accounting", "ATS 2", 9],
  ["GAC", "Government Accounting", "ATS 2", 7],
  ["QAN", "Quantitative Analysis", "ATS 2", 8],
  ["IFT", "Information Technology", "ATS 2", 7],
];

const TOPICS = {
  BAS: [
    ["The accounting equation and double entry", "Assets are funded by capital and liabilities, so Assets = Capital + Liabilities. Every transaction touches at least two accounts, one debited and one credited."],
    ["Books of original entry", "Day books record sales, purchases, returns and cash before posting to the ledger. They are the first written record of a transaction."],
    ["The trial balance", "A trial balance lists debit and credit balances. Equal totals prove arithmetic, not accuracy: omissions and compensating errors still balance."],
    ["Depreciation", "Straight line spreads the cost less residual value over useful life. Reducing balance applies a fixed rate to the carrying amount."],
    ["Bank reconciliation", "Differences arise from unpresented cheques, uncredited deposits, bank charges and standing orders. Adjust the cash book first, then the statement."],
    ["Control accounts", "A sales ledger control account summarises what debtors owe. It is checked against the list of debtor balances to catch posting errors."],
    ["Inventory valuation", "Inventory is measured at the lower of cost and net realisable value. Cost includes purchase price and costs of bringing goods to saleable condition."],
    ["Errors and suspense", "When the trial balance disagrees, the difference is parked in a suspense account until the error is traced and corrected."],
  ],
  ECO: [
    ["Scarcity and opportunity cost", "Resources are limited, so every choice forgoes the next best alternative. That forgone value is the opportunity cost."],
    ["Demand and supply", "Demand falls as price rises; supply rises with price. Equilibrium is where quantity demanded meets quantity supplied."],
    ["Elasticity", "Price elasticity of demand measures responsiveness. Necessities and goods with few substitutes are inelastic."],
    ["Production and costs", "Fixed costs do not vary with output; variable costs do. Average cost falls then rises as diminishing returns set in."],
    ["Market structures", "Monopoly has one seller, oligopoly a few, perfect competition many price takers. Structure shapes pricing and output."],
    ["Money and banking", "Money is a medium of exchange, a unit of account and a store of value. The central bank controls supply through open market operations."],
    ["Inflation", "A sustained rise in the general price level erodes purchasing power. It is measured with a consumer price index."],
  ],
  LAW: [
    ["Elements of a valid contract", "Offer, acceptance, consideration and intention to be legally bound. Writing is needed only for certain contracts, such as land."],
    ["Offer and acceptance", "An offer lapses on revocation before acceptance, rejection, death or expiry of a stated time. Acceptance must be communicated."],
    ["Consideration", "Consideration must be sufficient but need not be adequate. Past consideration generally does not support a contract."],
    ["Capacity", "Contracts with minors are usually voidable at the minor's option. The adult party remains bound."],
    ["Agency", "Agency arises by express appointment, implication, necessity, estoppel or ratification."],
    ["Partnership", "A dormant partner contributes capital without taking part in management. Partners are generally jointly liable."],
    ["Company law", "The Companies and Allied Matters Act is the principal statute governing registered companies in Nigeria."],
  ],
  COM: [
    ["The communication process", "A sender encodes a message, transmits it through a channel, and a receiver decodes it. Feedback closes the loop."],
    ["Barriers to communication", "Noise, jargon, poor listening and wrong channels all distort meaning. Plain wording and feedback reduce them."],
    ["Business letter writing", "Letters follow a conventional structure: heading, reference, salutation, body, closing and signature."],
    ["Reports", "A report states its purpose, method, findings and recommendations. Headings and short paragraphs carry the reader."],
    ["Meetings and minutes", "Minutes record decisions and actions, not the whole conversation. Each action names an owner."],
    ["Public speaking", "Prepare a clear opening, three points and a close. Practise aloud and keep notes brief."],
  ],
  PFA: [
    ["The conceptual framework", "Financial statements exist to give decision-useful information. Relevance and faithful representation are the two fundamental qualities."],
    ["IAS 16 property, plant and equipment", "Measure at cost, then depreciate. Revaluation is optional but must be applied consistently to a whole class."],
    ["IAS 2 inventories", "Measure at the lower of cost and net realisable value. Use FIFO or weighted average; LIFO is not permitted under IFRS."],
    ["IAS 37 provisions", "Recognise a provision when there is a present obligation, a probable outflow and a reliable estimate."],
    ["IAS 36 impairment", "An asset is impaired when carrying amount exceeds recoverable amount, the higher of fair value less costs to sell and value in use."],
    ["Revenue recognition", "Recognise revenue as performance obligations are satisfied, at the amount of consideration expected."],
    ["Partnership accounts", "Appropriation accounts share profit by salary, interest on capital and residual ratio. Current accounts track each partner's share."],
    ["Company accounts", "Share capital is credited at nominal value; any premium goes to the share premium account."],
    ["Statement of cash flows", "Classify cash flows as operating, investing and financing. Profit is adjusted for non-cash items and working capital movement."],
  ],
  GAC: [
    ["Public sector versus private sector", "Government accounting answers to law and the public interest. It reports on stewardship of public funds rather than profit."],
    ["Fund accounting", "Each fund is a separate accounting entity. Resources are accounted for within the fund that raised them."],
    ["IPSAS basics", "IPSAS is based on accrual accounting. It aligns public sector reporting with the framework used in the private sector."],
    ["Budgeting", "The budget is estimated, approved, executed and reported. Virement moves funds between sub-heads, subject to approval."],
    ["Treasury single account", "A single government account at the central bank consolidates balances and makes cash management visible."],
    ["Cash basis versus accrual basis", "Cash accounting records when money moves. Accrual records when the transaction occurs, regardless of cash."],
    ["Public procurement", "The Public Procurement Act requires competitive tendering and due process before government contracts are awarded."],
  ],
  QAN: [
    ["Averages", "The mean uses every value, the median resists extremes, and the mode is the most frequent value."],
    ["Measures of dispersion", "Range, variance and standard deviation describe spread. Standard deviation is in the same units as the data."],
    ["Simple and compound interest", "Simple interest is P x R x T. Compound interest grows the principal each period."],
    ["Present value", "Discounting reverses compounding: PV = FV / (1 + r)^n. It compares cash flows at different dates."],
    ["Probability", "Probability is favourable outcomes over total outcomes. Independent events multiply."],
    ["Ratios and proportions", "A ratio compares parts; a proportion states two ratios are equal. Scale factors convert between them."],
    ["Index numbers", "An index expresses a value relative to a base period, usually set to 100."],
    ["Regression and correlation", "Correlation measures association, not cause. Regression fits a line to predict one variable from another."],
  ],
  IFT: [
    ["Computer hardware and software", "Hardware is the physical equipment; software is the instructions. System software runs the machine, application software does the work."],
    ["Accounting information systems", "An AIS captures, stores and reports transactions. Controls at input, processing and output protect the data."],
    ["Spreadsheets", "Relative references shift when copied; absolute references are pinned with $. Functions compute, they do not store."],
    ["Databases", "A relational database stores data in tables linked by keys. Normalisation reduces duplication."],
    ["Controls and security", "Segregation of duties, passwords and backups protect systems. A control is only useful if it is monitored."],
    ["The internet and email", "Email is not secure by default. Attachments and links are the commonest route for malware."],
    ["E-commerce", "E-commerce covers online buying and selling. Payment gateways and encryption protect the transaction."],
  ],
};

/* [subject, topicIndex, prompt, options, correctIndex, explanation] */
const QUESTIONS = [
  ["BAS", 0, "The accounting equation states that:", ["Assets = Capital - Liabilities", "Assets = Capital + Liabilities", "Capital = Assets + Liabilities", "Liabilities = Assets + Capital"], 1,
    "Resources owned (assets) are funded by the owner (capital) and by outsiders (liabilities), so Assets = Capital + Liabilities."],
  ["BAS", 0, "Goods are bought on credit from a supplier. The correct entry is:", ["Dr Purchases, Cr Payables", "Dr Payables, Cr Purchases", "Dr Cash, Cr Purchases", "Dr Purchases, Cr Cash"], 0,
    "A credit purchase increases purchases (debit) and increases what is owed to the supplier (credit payables)."],
  ["BAS", 0, "Which of these is a current asset?", ["Motor vehicle", "Inventory", "Goodwill", "Ten-year loan"], 1,
    "Inventory is held for sale within the normal operating cycle. Vehicles and goodwill are non-current, and a loan is a liability."],
  ["BAS", 1, "Which of these is not a book of original entry?", ["Sales day book", "Purchases day book", "General ledger", "Cash book"], 2,
    "The general ledger is the book of final entry. Day books and the cash book record transactions first."],
  ["BAS", 2, "The main purpose of a trial balance is to:", ["Prove the arithmetic accuracy of the ledger", "Show the profit for the period", "Record cash receipts", "Value closing stock"], 0,
    "A trial balance checks that total debits equal total credits. It does not prove that every entry was posted to the right account."],
  ["BAS", 2, "A debit balance on the cash book means the business has:", ["Cash at bank or in hand per its own records", "An overdraft", "A liability to suppliers", "Unpaid expenses"], 0,
    "The cash book is an asset account, so a debit balance represents money the business holds."],
  ["BAS", 3, "Equipment costs N500,000 with a residual value of N50,000 and a useful life of five years. Annual straight-line depreciation is:", ["N90,000", "N100,000", "N80,000", "N110,000"], 0,
    "(500,000 - 50,000) / 5 = N90,000 per year."],
  ["BAS", 4, "An unpresented cheque in a bank reconciliation is:", ["Deducted from the bank statement balance", "Added to the bank statement balance", "Ignored", "Added to the cash book"], 0,
    "The business has already recorded the payment but the bank has not, so the statement balance is still higher and must be reduced."],
  ["BAS", 5, "A sales ledger control account balance should equal:", ["The total of the list of debtor balances", "The cash book balance", "Total sales for the year", "The trial balance total"], 0,
    "The control account summarises the same transactions as the individual debtor accounts, so the two must agree."],
  ["BAS", 6, "Inventory should be valued at:", ["Cost in all cases", "The lower of cost and net realisable value", "Selling price", "The higher of cost and market value"], 1,
    "Prudence and IAS 2 both require the lower of cost and net realisable value."],
  ["BAS", 7, "A suspense account is opened when:", ["The trial balance does not agree", "Profit is higher than expected", "Stock is missing at year end", "The bank statement reconciles"], 0,
    "The difference between the trial balance totals is parked in a suspense account until the error is found."],

  ["ECO", 0, "Opportunity cost is best described as:", ["The value of the next best alternative forgone", "The money paid for a good", "Total fixed cost", "The price of the most expensive option"], 0,
    "Choosing one use of a scarce resource means giving up the next best alternative; that forgone value is the opportunity cost."],
  ["ECO", 1, "A normal demand curve slopes:", ["Downward from left to right", "Upward from left to right", "Vertically", "Horizontally"], 0,
    "As price falls, quantity demanded normally rises, giving a downward-sloping curve."],
  ["ECO", 2, "Demand for a necessity such as salt is usually:", ["Elastic", "Inelastic", "Perfectly elastic", "Unit elastic"], 1,
    "There are few substitutes and it takes a small share of income, so quantity changes little when price changes."],
  ["ECO", 3, "Which cost does not change with output in the short run?", ["Raw materials", "Fixed cost", "Direct labour", "Packaging"], 1,
    "Fixed costs, such as rent, are incurred whether or not output is produced."],
  ["ECO", 4, "A market with a single seller is called a:", ["Monopoly", "Oligopoly", "Duopoly", "Perfect competition"], 0,
    "A monopoly has one seller; an oligopoly has a few, a duopoly exactly two."],
  ["ECO", 5, "The Central Bank controls the money supply mainly through:", ["Open market operations", "Setting income tax rates", "Fixing market prices", "Issuing business licences"], 0,
    "Buying and selling government securities changes the volume of money in circulation."],
  ["ECO", 6, "A sustained rise in the general price level is called:", ["Deflation", "Inflation", "Recession", "Devaluation"], 1,
    "Inflation is a sustained increase in the general price level, which reduces the purchasing power of money."],
  ["ECO", 3, "A good whose demand falls when income rises is:", ["An inferior good", "A normal good", "A luxury good", "A complementary good"], 0,
    "Inferior goods have negative income elasticity: people buy less of them as they become richer."],

  ["LAW", 0, "Which of these is required for a contract to be valid?", ["Offer and acceptance", "Consideration", "Intention to create legal relations", "All of these"], 3,
    "A binding contract needs offer, acceptance, consideration and an intention to be legally bound."],
  ["LAW", 0, "Which element is not required in every contract?", ["Offer", "Acceptance", "Consideration", "Written form"], 3,
    "Most contracts may be oral. Writing is required only for certain contracts, such as the sale of land."],
  ["LAW", 1, "An offer lapses when:", ["It is revoked before acceptance", "The offeree reads it", "The offeror writes it down", "A third party hears of it"], 0,
    "An offer may be revoked at any time before acceptance, and it also lapses on rejection, death or expiry of a stated time."],
  ["LAW", 2, "Consideration in a contract must be:", ["Sufficient but need not be adequate", "Exactly equal in value to what is received", "Paid in cash only", "Recorded in writing"], 0,
    "The law requires consideration to have some value, not to be a fair price."],
  ["LAW", 3, "A contract entered into by a minor is generally:", ["Void", "Voidable at the minor's option", "Fully binding on both parties", "Criminal"], 1,
    "Contracts with minors are usually voidable, so the minor may avoid them, while the adult remains bound."],
  ["LAW", 4, "An agency relationship may be created by:", ["Express appointment", "Implication from conduct", "Ratification", "All of these"], 3,
    "Agency arises by express appointment, implication, necessity, estoppel or ratification."],
  ["LAW", 5, "A partner who takes no active part in running the business but whose name is not used publicly is a:", ["Salaried employee", "Dormant partner", "Creditor", "Sole trader"], 1,
    "A dormant or sleeping partner contributes capital but does not take part in management."],
  ["LAW", 6, "The principal statute governing registered companies in Nigeria is the:", ["Companies and Allied Matters Act", "Sale of Goods Act", "Stamp Duties Act", "Labour Act"], 0,
    "CAMA is the main company law statute in Nigeria."],

  ["COM", 0, "Feedback in the communication process exists to:", ["Close the loop between receiver and sender", "Make the message longer", "Replace the channel", "Avoid encoding"], 0,
    "Feedback tells the sender how the message was received, which closes the communication loop."],
  ["COM", 2, "A business letter normally includes which of these?", ["Salutation and signature", "A table of contents", "An abstract", "A glossary"], 0,
    "A conventional business letter carries a salutation and a signature; abstracts and glossaries belong to longer reports."],
  ["COM", 3, "The findings of a report belong in which section?", ["The body", "The title page", "The reference list", "The appendix only"], 0,
    "Findings are the substance of the report body, and recommendations follow them."],
  ["COM", 4, "Minutes should record:", ["Decisions and actions with owners", "Every word spoken", "Only the attendance list", "Personal opinions"], 0,
    "Minutes are a record of what was decided and who must act, not a transcript."],
  ["COM", 1, "Jargon in a message is a barrier because it:", ["Obscures meaning for readers outside the field", "Shortens the message", "Adds feedback", "Improves encoding"], 0,
    "Specialist language saves words but excludes readers who do not share it."],

  ["PFA", 0, "The two fundamental qualitative characteristics of useful financial information are:", ["Relevance and faithful representation", "Comparability and timeliness", "Prudence and consistency", "Materiality and going concern"], 0,
    "The conceptual framework names relevance and faithful representation as fundamental; comparability, timeliness and others are enhancing."],
  ["PFA", 2, "Under IAS 2, which cost formula is not permitted?", ["FIFO", "Weighted average", "LIFO", "Specific identification"], 2,
    "IFRS prohibits LIFO because it reports stale inventory values."],
  ["PFA", 3, "A provision is recognised when there is:", ["A present obligation, a probable outflow and a reliable estimate", "A possible future loss only", "A signed contract only", "Any management decision"], 0,
    "All three conditions in IAS 37 must be met. Otherwise the item is a contingent liability, disclosed but not recognised."],
  ["PFA", 4, "Recoverable amount is the higher of:", ["Fair value less costs to sell and value in use", "Cost and carrying amount", "Selling price and book value", "Market value and replacement cost"], 0,
    "IAS 36 compares carrying amount with the higher of these two measures because the entity could either sell or keep using the asset."],
  ["PFA", 7, "When shares are issued above nominal value, the excess is credited to:", ["Share premium", "Share capital", "Retained earnings", "Revaluation reserve"], 0,
    "Share capital is credited at nominal value only; the premium is a separate equity reserve."],
  ["PFA", 8, "Depreciation charged in the year is in the statement of cash flows:", ["Added back to profit in operating activities", "Shown as an investing outflow", "Shown as a financing inflow", "Omitted entirely"], 0,
    "Depreciation is a non-cash expense, so it is added back when starting from profit."],
  ["PFA", 6, "In a partnership, interest on capital is:", ["An appropriation of profit", "An expense in the income statement", "A liability", "A cash withdrawal"], 0,
    "Interest on capital rewards partners for their investment and is shared out of profit, not charged as an expense."],

  ["GAC", 0, "Government accounting is primarily concerned with:", ["Stewardship of public funds", "Maximising profit", "Shareholder returns", "Market share"], 0,
    "Public entities account for money raised and spent by law, on behalf of the public."],
  ["GAC", 2, "IPSAS is based mainly on which accounting basis?", ["Accrual", "Cash only", "Modified cash only", "Tax basis"], 0,
    "IPSAS converges with IFRS and applies accrual accounting, though cash-basis IPSAS exists for transitional use."],
  ["GAC", 3, "Moving funds between approved budget sub-heads is called:", ["Virement", "Warrant", "Appropriation", "Subvention"], 0,
    "Virement transfers funds within a vote, usually with approval from the appropriate authority."],
  ["GAC", 4, "The main purpose of a treasury single account is to:", ["Consolidate government cash balances", "Increase tax rates", "Replace the budget", "Pay salaries directly"], 0,
    "A single account makes the government's cash position visible and prevents idle balances in many accounts."],
  ["GAC", 5, "Under cash-basis accounting, a transaction is recorded when:", ["Cash is received or paid", "The invoice is raised", "The contract is signed", "The goods are ordered"], 0,
    "Cash accounting follows the movement of money, not the timing of the underlying transaction."],

  ["QAN", 0, "The mean of 4, 8, 6 and 10 is:", ["7", "6", "8", "9"], 0,
    "(4 + 8 + 6 + 10) / 4 = 28 / 4 = 7."],
  ["QAN", 0, "The median of 3, 7, 5, 9 and 11 is:", ["7", "5", "9", "6"], 0,
    "In order: 3, 5, 7, 9, 11. The middle value is 7."],
  ["QAN", 0, "The mode of 2, 4, 4, 6 and 8 is:", ["4", "2", "6", "8"], 0,
    "The mode is the most frequently occurring value, which is 4."],
  ["QAN", 2, "Simple interest on N200,000 at 10% for three years is:", ["N60,000", "N20,000", "N66,200", "N50,000"], 0,
    "I = P x R x T = 200,000 x 0.10 x 3 = N60,000."],
  ["QAN", 2, "N100,000 is invested at 10% compound interest for two years. Total interest earned is:", ["N21,000", "N20,000", "N10,000", "N22,000"], 0,
    "100,000 x 1.10^2 = 121,000, so interest is N21,000."],
  ["QAN", 3, "The present value of N121,000 due in two years at 10% is:", ["N100,000", "N110,000", "N121,000", "N99,000"], 0,
    "PV = 121,000 / 1.10^2 = 121,000 / 1.21 = N100,000."],
  ["QAN", 4, "The probability of getting a head on one toss of a fair coin is:", ["1/2", "1/4", "1", "1/3"], 0,
    "Two equally likely outcomes, one of which is a head, gives 1/2."],
  ["QAN", 5, "If a : b = 2 : 3 and a = 8, then b is:", ["12", "10", "6", "16"], 0,
    "8 / 2 = 4, so each part is 4 and b = 3 x 4 = 12."],
  ["QAN", 5, "15% of 2,400 is:", ["360", "240", "320", "400"], 0,
    "0.15 x 2,400 = 360."],
  ["QAN", 7, "A correlation coefficient of -0.9 indicates:", ["A strong negative linear relationship", "No relationship", "A strong positive linear relationship", "A calculation error"], 0,
    "The sign gives direction and the size gives strength; -0.9 is strong and negative."],

  ["IFT", 0, "Which of these is system software?", ["An operating system", "A spreadsheet", "An accounting package", "A web browser"], 0,
    "System software runs the machine. Spreadsheets and packages are application software."],
  ["IFT", 1, "The three stages at which an accounting information system needs controls are:", ["Input, processing and output", "Sales, purchases and cash", "Draft, review and publish", "Read, write and delete"], 0,
    "Controls at each stage protect the completeness and accuracy of the data recorded."],
  ["IFT", 2, "In a spreadsheet, the $ in $B$4 makes the reference:", ["Absolute", "Relative", "Circular", "Invalid"], 0,
    "Absolute references stay fixed when a formula is copied to another cell."],
  ["IFT", 3, "Normalising a database mainly reduces:", ["Data duplication and inconsistency", "File size only", "The number of users", "Network speed"], 0,
    "Normalisation structures tables so each fact is stored once, which keeps records consistent."],
  ["IFT", 4, "Segregation of duties in a computer system means:", ["No single person controls a whole transaction", "Only managers use the system", "All staff share one password", "Backups are never tested"], 0,
    "Splitting authorisation, recording and custody makes fraud harder without collusion."],
  ["IFT", 5, "The commonest route for malware into an organisation is:", ["Email attachments and links", "Printed invoices", "Telephone calls", "Signed contracts"], 0,
    "Phishing through email remains the most frequent entry point for malware."],
];

const MATERIALS = [
  ["ATS 1 and ATS 2 syllabus map", "Guide", null, "Every subject and topic in the portal, in syllabus order", "2 days ago"],
  ["Accounting equation and double entry", "Note", "BAS", "Worked examples with debits and credits", "5 days ago"],
  ["Nigerian tax and VAT quick rules", "Sheet", "PFA", "Rates, allowances and the main Nigerian taxes", "1 week ago"],
  ["Formulae for quantitative analysis", "Sheet", "QAN", "Interest, present value, averages and probability", "2 weeks ago"],
  ["IPSAS and public sector terms", "Glossary", "GAC", "Twenty terms defined for government accounting", "3 weeks ago"],
  ["Spreadsheet shortcuts for accountants", "Sheet", "IFT", "The functions that carry most day-to-day work", "4 weeks ago"],
];

const NOTIFICATIONS = [
  ["Your first mock is ready to sit", "The full ATS 1 mock draws questions from all four subjects and is marked on submission.", "exam", -3],
  ["New topic notes published", "Notes and flashcards have been added for every seeded subject.", "material", -8],
  ["Set your level and subjects", "Choose ATS 1 or ATS 2 and the papers you are writing, and your dashboard will follow them.", "exam", -30],
  ["Weekly study summary", "Your study hours and practice accuracy for the past week are ready.", "report", -74],
  ["Practice set added", "Quantitative analysis timed practice has been added.", "practice", -98],
];

function insertSyllabus() {
  const insertSubject = db.prepare(
    "INSERT INTO subjects (code, title, level, lessons_total) VALUES (?, ?, ?, ?)"
  );
  const insertTopic = db.prepare(
    "INSERT INTO topics (subject_code, title, position) VALUES (?, ?, ?)"
  );
  const insertNote = db.prepare("INSERT INTO notes (topic_id, summary, body) VALUES (?, ?, ?)");
  const insertCard = db.prepare("INSERT INTO flashcards (topic_id, front, back) VALUES (?, ?, ?)");
  const insertQuestion = db.prepare(
    "INSERT INTO questions (subject_code, topic_id, prompt, options, correct_index, explanation) VALUES (?, ?, ?, ?, ?, ?)"
  );
  const insertAssessment = db.prepare(
    `INSERT INTO assessments
       (kind, subject_code, topic_id, title, description, question_count, time_limit_minutes, schedule_label)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertMaterial = db.prepare(
    "INSERT INTO materials (title, kind, subject_code, detail, added_label) VALUES (?, ?, ?, ?, ?)"
  );
  const insertNotification = db.prepare(
    "INSERT INTO notifications (title, body, kind, created_at) VALUES (?, ?, ?, ?)"
  );

  const topicIds = {};

  for (const [code, title, level, lessons] of SUBJECTS) {
    insertSubject.run(code, title, level, lessons);
    topicIds[code] = [];
    TOPICS[code].forEach(([topicTitle, summary], index) => {
      const result = insertTopic.run(code, topicTitle, index + 1);
      const topicId = Number(result.lastInsertRowid);
      topicIds[code].push(topicId);
      insertNote.run(
        topicId,
        summary,
        [
          summary,
          "",
          "What the exam expects",
          `Questions on this topic are usually short and applied. Expect to ${summary
            .split(".")[0]
            .toLowerCase()
            .split(" ")
            .slice(0, 8)
            .join(" ")}.`,
          "",
          "Common mistake",
          "Candidates lose marks by answering from memory instead of applying the rule to the figures given. Read the stem twice, then write the treatment before you compute.",
        ].join("\n")
      );
      insertCard.run(topicId, topicTitle, summary);
    });
  }

  for (const [subject, topicIndex, prompt, options, correct, explanation] of QUESTIONS) {
    const topicId = topicIds[subject][topicIndex];
    insertQuestion.run(subject, topicId, prompt, JSON.stringify(options), correct, explanation);
  }

  const countOf = (code, topicId) =>
    topicId
      ? db.prepare("SELECT COUNT(*) AS n FROM questions WHERE topic_id = ?").get(topicId).n
      : db.prepare("SELECT COUNT(*) AS n FROM questions WHERE subject_code = ?").get(code).n;

  // Papers are sized from the questions that actually exist, so a mock never
  // promises ten questions and then draws two.
  for (const [code, title] of SUBJECTS) {
    const bank = countOf(code, null);
    const questions = Math.min(10, bank);
    if (!questions) continue;

    insertAssessment.run(
      "practice",
      code,
      null,
      `${title} practice`,
      `A practice set drawn from every ${code} topic, each answer marked with its explanation.`,
      questions,
      Math.max(6, Math.round(questions * 1.2)),
      null
    );
    insertAssessment.run(
      "exam",
      code,
      null,
      `${title} mock`,
      `A timed mock for ${title}, mirroring the CBT paper. Autosubmits when the clock ends.`,
      questions,
      Math.ceil(questions * 1.5),
      "Mirrors the CBT paper"
    );
  }

  // One focused practice set and one short timed check per topic.
  for (const [code] of SUBJECTS) {
    for (const topicId of topicIds[code]) {
      const count = countOf(code, topicId);
      if (!count) continue;
      const topic = db.prepare("SELECT title FROM topics WHERE id = ?").get(topicId);
      insertAssessment.run(
        "practice",
        code,
        topicId,
        topic.title,
        "Focused practice on this topic, with an explanation for every answer.",
        count,
        Math.max(4, count),
        null
      );
      insertAssessment.run(
        "exam",
        code,
        topicId,
        `${topic.title} · topic check`,
        "A short timed check on a single topic.",
        count,
        Math.max(3, count),
        "Short timed check"
      );
    }
  }

  for (const row of MATERIALS) insertMaterial.run(...row);

  for (const [title, body, kind, hours] of NOTIFICATIONS) {
    insertNotification.run(title, body, kind, new Date(Date.now() + hours * 36e5).toISOString());
  }
}

export function seedIfEmpty() {
  const subjectCount = db.prepare("SELECT COUNT(*) AS n FROM subjects").get().n;
  if (subjectCount > 0) return;
  insertSyllabus();
}
