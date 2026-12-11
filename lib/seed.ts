import type { DemoState } from "./types";

export const TZ = "Asia/Manila";
export const INSTITUTION = "Sample Philippine College of Information Technology";
export const TERM_LABEL = "2nd Semester · A.Y. 2026–2027";
export const PASSWORD = "Archive2026!";
export const STORAGE_KEY = "provenance.demo.v1";

/** Signal scoring constants (documented for users in the monitor explanation panel). */
export const SIG = {
  base: 8,
  paste: 22,
  pasteCap: 66,
  shortWindow: 15,
  shortWindowMin: 30,
  fewRevisions: 10,
  minRevisions: 3,
};

/* ---------- Seeded demo data (fictional) ---------- */
export function seedState(): DemoState {
  const users = [
    { id:'u1', name:'Alex Rivera', email:'admin@provenance.demo', role:'Administrator', dept:'Office of Academic Affairs', status:'Active', lastActive:'Today, 8:40 AM', demo:true },
    { id:'u2', name:'Mira Santos', email:'instructor@provenance.demo', role:'Instructor', dept:'Computer Science', status:'Active', lastActive:'Today, 9:12 AM', demo:true },
    { id:'u3', name:'Daniel Cruz', email:'daniel.cruz@provenance.demo', role:'Instructor', dept:'Information Technology', status:'Active', lastActive:'Yesterday, 4:31 PM' },
    { id:'u4', name:'Bea Navarro', email:'bea.navarro@provenance.demo', role:'Instructor', dept:'Computer Networks', status:'Active', lastActive:'Dec 8, 11:05 AM' },
    { id:'u5', name:'Jamie Reyes', email:'student@provenance.demo', role:'Student', dept:'BS Computer Science', status:'Active', lastActive:'Today, 9:28 AM', demo:true },
    { id:'u6', name:'Sam Flores', email:'sam.flores@provenance.demo', role:'Student', dept:'BS Computer Science', status:'Active', lastActive:'Today, 7:55 AM' },
    { id:'u7', name:'Casey Mendoza', email:'casey.mendoza@provenance.demo', role:'Student', dept:'BS Information Technology', status:'Active', lastActive:'Dec 8, 6:20 PM' },
    { id:'u8', name:'Taylor Garcia', email:'taylor.garcia@provenance.demo', role:'Student', dept:'BS Information Technology', status:'Active', lastActive:'Dec 8, 2:10 PM' },
    { id:'u9', name:'Jordan Lim', email:'jordan.lim@provenance.demo', role:'Student', dept:'BS Information Technology', status:'Active', lastActive:'Dec 7, 8:02 PM' },
    { id:'u10', name:'Morgan Dela Cruz', email:'morgan.delacruz@provenance.demo', role:'Student', dept:'BS Computer Science', status:'Active', lastActive:'Dec 8, 9:44 AM' },
    { id:'u11', name:'Riley Bautista', email:'riley.bautista@provenance.demo', role:'Student', dept:'BS Information Technology', status:'Active', lastActive:'Dec 6, 3:18 PM' },
    { id:'u12', name:'Pat Villanueva', email:'itstaff@provenance.demo', role:'IT Staff', dept:'IT Services', status:'Active', lastActive:'Today, 8:05 AM', demo:true }
  ];

  const courses = [
    { id:'c1', code:'CS201', title:'Data Structures and Algorithms', section:'BSCS-2A', instructorId:'u2', term:'2nd Semester', ay:'2026–2027', dept:'Computer Science', enrolled:32, status:'Active',
      description:'Core data structures — lists, stacks, queues, trees — with complexity analysis and implementation practice in Python.',
      studentIds:['u5','u6','u10'],
      announcements:[
        { title:'Linked list reflection due Sunday', body:'Assignment 1 is open. The writing workspace keeps your drafts if you close the tab.', at:'2026-12-05T08:10:00+08:00' },
        { title:'Replay recording posted', body:'“Building a Linked List” now has 8 checkpoints. Replay is available in your Replay Library.', at:'2026-12-04T17:40:00+08:00' }
      ] },
    { id:'c2', code:'IT204', title:'Web Development', section:'BSIT-2B', instructorId:'u3', term:'2nd Semester', ay:'2026–2027', dept:'Information Technology', enrolled:28, status:'Active',
      description:'Browser-side web development: semantic HTML, CSS layout, DOM scripting, and accessible form behaviour.',
      studentIds:['u5','u7','u9','u11'],
      announcements:[
        { title:'Snippets for form validation', body:'Check the Coding Lab project “Form Validation”. The starter includes a commented solution outline.', at:'2026-12-06T13:00:00+08:00' }
      ] },
    { id:'c3', code:'NET210', title:'Computer Networks', section:'BSIT-2A', instructorId:'u4', term:'2nd Semester', ay:'2026–2027', dept:'Computer Networks', enrolled:24, status:'Active',
      description:'Network models, addressing, subnetting, and basic troubleshooting with structured lab notes.',
      studentIds:['u5','u8'],
      announcements:[
        { title:'Subnetting walkthrough replay', body:'The recorded walkthrough stays open until the end of the term.', at:'2026-11-28T15:30:00+08:00' }
      ] },
    { id:'c4', code:'DB202', title:'Database Systems', section:'BSIT-2B', instructorId:'u3', term:'2nd Semester', ay:'2026–2027', dept:'Information Technology', enrolled:30, status:'Active',
      description:'Relational modelling, normalisation, SQL fundamentals, and schema design documentation.',
      studentIds:['u5','u7','u9','u11'],
      announcements:[] }
  ];

  const assignments = [
    { id:'a1', title:'Linked List Implementation Reflection', courseId:'c1', type:'Reflection', due:'2026-12-14T23:59:00+08:00', status:'Open', monitor:true, format:'Rich text document', points:20, submissionCount:18,
      instructions:'Write a reflection of 300–600 words on how you built a singly linked list. Explain one design decision and one problem you met. The writing workspace saves drafts in this browser.',
      disclosure:'This assignment has an advisory writing-process monitor. It records drafting events and large text insertions inside this editor. A signal is advisory only — it never changes a grade, blocks a submission, or creates a misconduct finding.' },
    { id:'a2', title:'JavaScript Form Validation', courseId:'c2', type:'Exercise', due:'2026-12-11T23:59:00+08:00', status:'Due soon', monitor:false, format:'Rich text document', points:15, submissionCount:22,
      instructions:'Describe how you validated a course feedback form in the browser. Include the events you handled and the messages you showed to users. 250–450 words.',
      disclosure:'Advisory monitoring is turned off for this assignment.' },
    { id:'a3', title:'Subnetting Practice Notes', courseId:'c3', type:'Lab report', due:'2026-12-09T17:00:00+08:00', status:'Closed', monitor:true, format:'Rich text document', points:15, submissionCount:24,
      instructions:'Document your working for the three subnetting exercises. Show the borrow calculation and the resulting host range for each.',
      disclosure:'Advisory monitoring was enabled. Drafting events were recorded locally in the browser.' },
    { id:'a4', title:'Relational Schema Design', courseId:'c4', type:'Design document', due:'2026-12-18T23:59:00+08:00', status:'Open', monitor:true, format:'Rich text document', points:25, submissionCount:12,
      instructions:'Produce a schema for a small enrolment system. List entities, keys, relationships, and the normal form you reached with a one-line reason.',
      disclosure:'This assignment has an advisory writing-process monitor. Monitoring is advisory and human-reviewed.' },
    { id:'a5', title:'DOM Event Handling Exercise', courseId:'c2', type:'Exercise', due:'2026-12-10T23:59:00+08:00', status:'Due soon', monitor:true, format:'Rich text document', points:10, submissionCount:20,
      instructions:'Explain event delegation in 200–300 words and give one example from your own form work.',
      disclosure:'Advisory monitoring is enabled. Only drafting events inside the editor are recorded.' },
    { id:'a6', title:'Stack and Queue Comparison', courseId:'c1', type:'Short essay', due:'2026-12-20T23:59:00+08:00', status:'Open', monitor:true, format:'Rich text document', points:20, submissionCount:9,
      instructions:'Compare stacks and queues using two practical examples each, and state which operations differ in complexity.',
      disclosure:'Advisory monitoring is enabled. A signal does not change your grade.' }
  ];

  const submissions = [
    { id:'s1', assignmentId:'a1', studentId:'u5', title:'Reflection: Building a Linked List in Python', words:512, submittedAt:'2026-12-05T21:20:00+08:00', updatedAt:'2026-12-05T21:20:00+08:00',
      events:[
        { type:'start', label:'Draft opened', at:'2026-12-05T19:05:00+08:00' },
        { type:'save', label:'Draft saved', at:'2026-12-05T19:22:00+08:00' },
        { type:'revise', label:'Draft saved after revision', at:'2026-12-05T19:58:00+08:00' },
        { type:'revise', label:'Draft saved after revision', at:'2026-12-05T20:31:00+08:00' },
        { type:'revise', label:'Draft saved after revision', at:'2026-12-05T21:14:00+08:00' },
        { type:'submit', label:'Submitted by student', at:'2026-12-05T21:20:00+08:00' }
      ],
      explanation:null,
      review:{ status:'none', note:'', history:[] } },
    { id:'s2', assignmentId:'a1', studentId:'u6', title:'How I Built a Singly Linked List', words:604, submittedAt:'2026-12-06T21:32:00+08:00', updatedAt:'2026-12-06T21:32:00+08:00',
      events:[
        { type:'start', label:'Draft opened', at:'2026-12-06T21:10:00+08:00' },
        { type:'paste', label:'Large text insertion detected', chars:1420, at:'2026-12-06T21:20:00+08:00' },
        { type:'paste', label:'Large text insertion detected', chars:980, at:'2026-12-06T21:26:00+08:00' },
        { type:'revise', label:'Draft saved after revision', at:'2026-12-06T21:30:00+08:00' },
        { type:'submit', label:'Submitted by student', at:'2026-12-06T21:32:00+08:00' }
      ],
      explanation:{ text:'I drafted the outline in a notes app while offline during a brownout, then pasted my own notes back into the workspace. The two insertions were those note blocks before I rewrote the paragraphs.', at:'2026-12-07T08:12:00+08:00' },
      review:{ status:'explanation-received', note:'', history:[{ at:'2026-12-07T08:12:00+08:00', status:'explanation-received', note:'Student explanation received.', by:'System' }] } },
    { id:'s3', assignmentId:'a1', studentId:'u10', title:'Linked List Reflection — My Process', words:488, submittedAt:'2026-12-06T09:35:00+08:00', updatedAt:'2026-12-06T09:35:00+08:00',
      events:[
        { type:'start', label:'Draft opened', at:'2026-12-06T08:10:00+08:00' },
        { type:'paste', label:'Large text insertion detected', chars:1100, at:'2026-12-06T08:40:00+08:00' },
        { type:'revise', label:'Draft saved after revision', at:'2026-12-06T08:55:00+08:00' },
        { type:'revise', label:'Draft saved after revision', at:'2026-12-06T09:30:00+08:00' },
        { type:'submit', label:'Submitted by student', at:'2026-12-06T09:35:00+08:00' }
      ],
      explanation:null,
      review:{ status:'needs-context', note:'Please describe what you pasted into the draft.', history:[{ at:'2026-12-06T14:02:00+08:00', status:'needs-context', note:'Asked student for context on the large insertion.', by:'u2' }] } },
    { id:'s4', assignmentId:'a2', studentId:'u7', title:'Validating the Course Feedback Form', words:396, submittedAt:'2026-12-02T19:02:00+08:00', updatedAt:'2026-12-02T19:02:00+08:00',
      events:[
        { type:'start', label:'Draft opened', at:'2026-12-02T18:00:00+08:00' },
        { type:'paste', label:'Large text insertion detected', chars:1300, at:'2026-12-02T18:12:00+08:00' },
        { type:'paste', label:'Large text insertion detected', chars:760, at:'2026-12-02T18:20:00+08:00' },
        { type:'revise', label:'Draft saved after revision', at:'2026-12-02T18:50:00+08:00' },
        { type:'submit', label:'Submitted by student', at:'2026-12-02T19:02:00+08:00' }
      ],
      explanation:{ text:'I pasted the code comments from my own repository README, then wrote the explanation around them.', at:'2026-12-03T07:40:00+08:00' },
      review:{ status:'cleared', note:'Reviewed the pasted block against the student repository. The inserted text was the student’s own README excerpt. No further action required.', history:[
        { at:'2026-12-03T07:40:00+08:00', status:'explanation-received', note:'Student explanation received.', by:'System' },
        { at:'2026-12-03T09:15:00+08:00', status:'cleared', note:'Reviewed the pasted block against the student repository. The inserted text was the student’s own README excerpt. No further action required.', by:'u3' }
      ] } },
    { id:'s5', assignmentId:'a2', studentId:'u9', title:'Form Validation Notes', words:311, submittedAt:'2026-12-03T16:20:00+08:00', updatedAt:'2026-12-03T16:20:00+08:00',
      events:[
        { type:'start', label:'Draft opened', at:'2026-12-03T14:10:00+08:00' },
        { type:'save', label:'Draft saved', at:'2026-12-03T14:40:00+08:00' },
        { type:'revise', label:'Draft saved after revision', at:'2026-12-03T15:20:00+08:00' },
        { type:'revise', label:'Draft saved after revision', at:'2026-12-03T15:55:00+08:00' },
        { type:'submit', label:'Submitted by student', at:'2026-12-03T16:20:00+08:00' }
      ],
      explanation:null,
      review:{ status:'none', note:'', history:[] } },
    { id:'s6', assignmentId:'a4', studentId:'u11', title:'Enrolment Schema Draft', words:702, submittedAt:'2026-12-06T20:44:00+08:00', updatedAt:'2026-12-06T20:44:00+08:00',
      events:[
        { type:'start', label:'Draft opened', at:'2026-12-06T20:05:00+08:00' },
        { type:'paste', label:'Large text insertion detected', chars:1900, at:'2026-12-06T20:11:00+08:00' },
        { type:'paste', label:'Large text insertion detected', chars:1200, at:'2026-12-06T20:15:00+08:00' },
        { type:'revise', label:'Draft saved after revision', at:'2026-12-06T20:40:00+08:00' },
        { type:'submit', label:'Submitted by student', at:'2026-12-06T20:44:00+08:00' }
      ],
      explanation:null,
      review:{ status:'none', note:'', history:[] } },
    { id:'s7', assignmentId:'a5', studentId:'u5', title:'Event Delegation in Our Form', words:268, submittedAt:'2026-12-04T18:05:00+08:00', updatedAt:'2026-12-04T18:05:00+08:00',
      events:[
        { type:'start', label:'Draft opened', at:'2026-12-04T16:40:00+08:00' },
        { type:'save', label:'Draft saved', at:'2026-12-04T17:05:00+08:00' },
        { type:'revise', label:'Draft saved after revision', at:'2026-12-04T17:35:00+08:00' },
        { type:'revise', label:'Draft saved after revision', at:'2026-12-04T17:52:00+08:00' },
        { type:'submit', label:'Submitted by student', at:'2026-12-04T18:05:00+08:00' }
      ],
      explanation:null,
      review:{ status:'none', note:'', history:[] } },
    { id:'s8', assignmentId:'a6', studentId:'u6', title:'Stacks, Queues, and Where They Fit', words:531, submittedAt:'2026-12-07T17:02:00+08:00', updatedAt:'2026-12-07T17:02:00+08:00',
      events:[
        { type:'start', label:'Draft opened', at:'2026-12-07T16:00:00+08:00' },
        { type:'paste', label:'Large text insertion detected', chars:1500, at:'2026-12-07T16:24:00+08:00' },
        { type:'revise', label:'Draft saved after revision', at:'2026-12-07T16:50:00+08:00' },
        { type:'submit', label:'Submitted by student', at:'2026-12-07T17:02:00+08:00' }
      ],
      explanation:{ text:'I inserted my comparison table from a spreadsheet, then wrote the essay paragraphs myself around it.', at:'2026-12-08T08:30:00+08:00' },
      review:{ status:'needs-context', note:'Table insert is fine. Please confirm the essay paragraphs were written without a writing assistant.', history:[
        { at:'2026-12-08T08:30:00+08:00', status:'explanation-received', note:'Student explanation received.', by:'System' },
        { at:'2026-12-08T10:05:00+08:00', status:'needs-context', note:'Table insert is fine. Please confirm the essay paragraphs were written without a writing assistant.', by:'u2' }
      ] } }
  ];

  const pyCheckpoints = [
    { title:'Start with the node class', kind:'Code edit', note:'Each node holds a value and a pointer. Keep the constructor small so the structure stays easy to read.',
      code:'# Linked list demo\nclass Node:\n    def __init__(self, value):\n        self.value = value\n        self.next = None\n\nn1 = Node(10)\nprint(n1.value, n1.next)',
      output:'10 None' },
    { title:'Add a container class', kind:'Explanation', note:'The list keeps one reference: the head. Every other node is reached by walking next pointers.',
      code:'class Node:\n    def __init__(self, value):\n        self.value = value\n        self.next = None\n\nclass LinkedList:\n    def __init__(self):\n        self.head = None\n\nnumbers = LinkedList()\nprint(numbers.head)',
      output:'None' },
    { title:'Implement append', kind:'Code edit', note:'Two cases: an empty list, and a list that already has nodes. The temporary pointer walks to the last node.',
      code:'class LinkedList:\n    def __init__(self):\n        self.head = None\n\n    def append(self, value):\n        node = Node(value)\n        if self.head is None:\n            self.head = node\n            return\n        last = self.head\n        while last.next:\n            last = last.next\n        last.next = node\n\nnumbers = LinkedList()\nnumbers.append(4)\nnumbers.append(9)\nprint(numbers.head.value)',
      output:'4' },
    { title:'Walk the chain', kind:'Run output', note:'A traversal collects values in order. This is the base for printing the list.',
      code:'def to_list(self):\n    values = []\n    current = self.head\n    while current:\n        values.append(current.value)\n        current = current.next\n    return values\n\nprint(numbers.to_list())',
      output:'[4, 9]' },
    { title:'Remove the duplicate walk logic', kind:'Code edit', note:'The append method repeats the traversal. Factor the walk into one helper so the behaviour lives in one place.',
      code:'class LinkedList:\n    def __init__(self):\n        self.head = None\n\n    def last(self):\n        node = self.head\n        while node and node.next:\n            node = node.next\n        return node\n\n    def append(self, value):\n        node = Node(value)\n        if self.head is None:\n            self.head = node\n        else:\n            self.last().next = node\n\nnumbers.append(12)\nprint(numbers.to_list())',
      output:'[4, 9, 12]' },
    { title:'Add length tracking', kind:'Explanation', note:'Counting on every call is O(n). A stored counter keeps len() at O(1) at the cost of one integer.',
      code:'class LinkedList:\n    def __init__(self):\n        self.head = None\n        self.count = 0\n\n    def append(self, value):\n        node = Node(value)\n        if self.head is None:\n            self.head = node\n        else:\n            self.last().next = node\n        self.count += 1\n\nprint(numbers.count)',
      output:'3' },
    { title:'Handle the empty case', kind:'Instructor note', note:'Guard clauses belong at the top. This avoids a second level of nesting for every method.',
      code:'def remove_first(self):\n    if self.head is None:\n        return None\n    value = self.head.value\n    self.head = self.head.next\n    self.count -= 1\n    return value\n\nprint(numbers.remove_first())\nprint(numbers.to_list())',
      output:'4\n[9, 12]' },
    { title:'Wrap up and next steps', kind:'Explanation', note:'This list is singly linked. Doubly linked lists add a previous pointer so removal in the middle is O(1) once you hold the node.',
      code:'# Final state of the demo\nnumbers = LinkedList()\nfor value in (9, 12, 30):\n    numbers.append(value)\n\nprint(numbers.to_list())\nprint(numbers.count)',
      output:'[9, 12, 30]\n3' }
  ];

  const jsCheckpoints = [
    { title:'Read the form structure', kind:'Explanation', note:'The form has three fields and one submit button. Start by understanding the markup before you add behaviour.',
      code:'const form = document.querySelector("#feedback");\nconst email = document.querySelector("#email");\n\nform.addEventListener("submit", function (event) {\n  event.preventDefault();\n  console.log("submitted");\n});',
      output:'submitted' },
    { title:'Stop the default submit', kind:'Code edit', note:'Prevent the page reload first, then validate. This keeps control inside the script.',
      code:'form.addEventListener("submit", function (event) {\n  event.preventDefault();\n  const value = email.value.trim();\n  console.log("checking", value);\n});',
      output:'checking ada@example.com' },
    { title:'Add an email pattern check', kind:'Code edit', note:'A simple pattern is enough for a class exercise. Do not rely on it for security.',
      code:'function isEmail(value) {\n  return /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(value);\n}\n\nconsole.log(isEmail("ada@example.com"));\nconsole.log(isEmail("ada@"));',
      output:'true\nfalse' },
    { title:'Show a message next to the field', kind:'Run output', note:'Write the message into the existing error element instead of alert(). Screen readers hear it through aria-live.',
      code:'function showError(field, message) {\n  const box = document.querySelector("#" + field + "-error");\n  box.textContent = message;\n  box.hidden = false;\n}\n\nshowError("email", "Enter a valid email address");',
      output:'email-error: Enter a valid email address' },
    { title:'Clear the message on input', kind:'Code edit', note:'Clear stale errors as the user types. Keep the parse of the value inside the same handler.',
      code:'email.addEventListener("input", function () {\n  const box = document.querySelector("#email-error");\n  box.hidden = true;\n  if (isEmail(email.value.trim())) {\n    console.log("looks valid");\n  }\n});',
      output:'looks valid' },
    { title:'Delegate the field events', kind:'Explanation', note:'One listener on the form covers every field. This is event delegation and it survives added fields.',
      code:'form.addEventListener("input", function (event) {\n  const field = event.target;\n  if (!field.name) return;\n  console.log("field changed:", field.name, event.type);\n});',
      output:'field changed: email input' },
    { title:'Review the finished script', kind:'Instructor note', note:'The handler validates on submit, clears errors on input, and never blocks the user from reading the message.',
      code:'form.addEventListener("submit", function (event) {\n  event.preventDefault();\n  const value = email.value.trim();\n  if (!isEmail(value)) {\n    showError("email", "Enter a valid email address");\n    email.focus();\n    return;\n  }\n  console.log("form ready to send");\n});',
      output:'form ready to send' }
  ];

  const netCheckpoints = [
    { title:'The task: split 192.168.10.0/24', kind:'Explanation', note:'We need four subnets of equal size. That means borrowing two host bits, because 2^2 = 4.',
      code:'# Subnetting walkthrough\nnetwork = "192.168.10.0/24"\nneeded_subnets = 4\nborrow = 2\nprint(network, "->", 2 ** borrow, "subnets")',
      output:'192.168.10.0/24 -> 4 subnets' },
    { title:'Write the new mask', kind:'Code edit', note:'Borrowing two bits gives /26, or 255.255.255.192. Each subnet has 64 addresses.',
      code:'prefix = 24 + borrow\nblock = 256 // (2 ** borrow)\nprint("new prefix:", "/" + str(prefix))\nprint("block size:", block)',
      output:'new prefix: /26\nblock size: 64' },
    { title:'List the network addresses', kind:'Run output', note:'Subnets start at 0, 64, 128, and 192 in the last octet.',
      code:'base = 0\nfor i in range(4):\n    start = base + i * block\n    print("subnet", i + 1, ":", "192.168.10." + str(start) + "/26")',
      output:'' },
    { title:'Find the usable host range', kind:'Explanation', note:'The first address is the network ID, the last is broadcast. Usable hosts are the addresses between them.',
      code:'start = 64\nprint("network:", start)\nprint("first host:", start + 1)\nprint("last host:", start + 62)\nprint("broadcast:", start + 63)',
      output:'network: 64\nfirst host: 65\nlast host: 126\nbroadcast: 127' },
    { title:'Check the overlap', kind:'Code edit', note:'Each subnet ends before the next one begins. Confirm the ranges do not collide.',
      code:'ranges = []\nfor i in range(4):\n    start = i * block\n    ranges.append((start, start + block - 1))\nprint(ranges)',
      output:'[(0, 63), (64, 127), (128, 191), (192, 255)]' },
    { title:'Answer a student question', kind:'Instructor note', note:'Question from the class: why not borrow three bits? Because that gives eight subnets of 32 addresses, and we only need four.',
      code:'for bits in (1, 2, 3):\n    subnets = 2 ** bits\n    hosts = (256 // subnets) - 2\n    print(bits, "bits ->", subnets, "subnets,", hosts, "hosts each")',
      output:'1 bits -> 2 subnets, 126 hosts each\n2 bits -> 4 subnets, 62 hosts each\n3 bits -> 8 subnets, 30 hosts each' },
    { title:'Summarise the method', kind:'Explanation', note:'Order of work: count the needed subnets, borrow bits, write the new mask, then list ranges and strip the network and broadcast addresses.',
      code:'# Summary\n# 1. subnets needed -> bits to borrow\n# 2. new prefix = old prefix + bits\n# 3. block size = 256 / subnets\n# 4. list ranges, drop first and last address\nprint("method complete")',
      output:'method complete' }
  ];

  const sessions = [
    { id:'ss1', title:'Building a Linked List', courseId:'c1', instructorId:'u2', duration:'18:40', recordedAt:'2026-12-04T16:20:00+08:00', currentStep:4, checkpoints:pyCheckpoints },
    { id:'ss2', title:'DOM Events and Form Validation', courseId:'c2', instructorId:'u3', duration:'22:15', recordedAt:'2026-12-02T10:05:00+08:00', currentStep:6, checkpoints:jsCheckpoints },
    { id:'ss3', title:'Subnetting Walkthrough', courseId:'c3', instructorId:'u4', duration:'14:05', recordedAt:'2026-11-28T14:10:00+08:00', currentStep:6, checkpoints:netCheckpoints }
  ];

  const notifications = [
    { id:'n1', roles:['Instructor'], title:'Student explanation received', body:'Sam Flores added an explanation to “How I Built a Singly Linked List”.', at:'2026-12-07T08:12:00+08:00', read:false, go:{ page:'integrity', id:'s2' } },
    { id:'n2', roles:['Instructor'], title:'Three cases need review', body:'Two submissions carry a review-suggested or elevated signal.', at:'2026-12-08T09:30:00+08:00', read:false, go:{ page:'integrity' } },
    { id:'n3', roles:['Student'], title:'New replay checkpoints', body:'“DOM Events and Form Validation” now has 7 checkpoints.', at:'2026-12-03T09:00:00+08:00', read:false, go:{ page:'replay', id:'ss2' } },
    { id:'n4', roles:['Student'], title:'Draft saved', body:'Your reflection draft was saved in this browser.', at:'2026-12-05T21:18:00+08:00', read:true, go:{ page:'writing', id:'a1' } },
    { id:'n5', roles:['Administrator'], title:'Advisory case cleared', body:'Daniel Cruz cleared one advisory case after review.', at:'2026-12-03T09:15:00+08:00', read:false, go:{ page:'integrity' } },
    { id:'n6', roles:['IT Staff'], title:'Demo data restored', body:'The seeded dataset was written to this browser at sign-in.', at:'2026-12-09T08:00:00+08:00', read:true, go:{ page:'security' } },
    { id:'n7', roles:['Administrator','IT Staff'], title:'Retention setting changed', body:'Retention is set to 90 days. This is illustrative and is not enforced by this prototype.', at:'2026-12-08T15:40:00+08:00', read:true, go:{ page:'settings' } }
  ];

  const audit = [
    { id:'e1', at:'2026-12-09T08:04:00+08:00', actorId:'u12', actorName:'Pat Villanueva', role:'IT Staff', action:'Signed in', record:'Demo session', status:'Success' },
    { id:'e2', at:'2026-12-09T08:40:00+08:00', actorId:'u1', actorName:'Alex Rivera', role:'Administrator', action:'Viewed institution report', record:'Term report — 2nd Semester', status:'Success' },
    { id:'e3', at:'2026-12-08T15:40:00+08:00', actorId:'u1', actorName:'Alex Rivera', role:'Administrator', action:'Changed retention setting', record:'Privacy & Settings', status:'Success' },
    { id:'e4', at:'2026-12-08T10:05:00+08:00', actorId:'u2', actorName:'Mira Santos', role:'Instructor', action:'Recorded review decision', record:'Advisory case — Sam Flores (s8)', status:'Needs context' },
    { id:'e5', at:'2026-12-07T17:02:00+08:00', actorId:'u6', actorName:'Sam Flores', role:'Student', action:'Submitted writing', record:'Stack and Queue Comparison', status:'Submitted' },
    { id:'e6', at:'2026-12-07T08:12:00+08:00', actorId:'u6', actorName:'Sam Flores', role:'Student', action:'Submitted student explanation', record:'Advisory case — Linked List Reflection', status:'Received' },
    { id:'e7', at:'2026-12-06T21:26:00+08:00', actorId:'u6', actorName:'Sam Flores', role:'Student', action:'Large text insertion detected', record:'Linked List Reflection draft', status:'Signal recorded' },
    { id:'e8', at:'2026-12-04T16:20:00+08:00', actorId:'u2', actorName:'Mira Santos', role:'Instructor', action:'Saved coding session recording', record:'Building a Linked List', status:'Saved' },
    { id:'e9', at:'2026-12-03T09:15:00+08:00', actorId:'u3', actorName:'Daniel Cruz', role:'Instructor', action:'Recorded review decision', record:'Advisory case — Casey Mendoza (s4)', status:'Cleared' },
    { id:'e10', at:'2026-12-02T11:10:00+08:00', actorId:'u3', actorName:'Daniel Cruz', role:'Instructor', action:'Updated assignment', record:'DOM Event Handling Exercise', status:'Saved' },
    { id:'e11', at:'2026-12-01T09:00:00+08:00', actorId:'u1', actorName:'Alex Rivera', role:'Administrator', action:'Created course', record:'DB202 — Database Systems', status:'Created' },
    { id:'e12', at:'2026-11-28T14:30:00+08:00', actorId:'u4', actorName:'Bea Navarro', role:'Instructor', action:'Saved coding session recording', record:'Subnetting Walkthrough', status:'Saved' }
  ];

  const drafts = {
    'a1:u5': { title:'Reflection: Building a Linked List in Python',
      html:'<p>I built a singly linked list in Python by starting with a small node class. The node holds a value and a reference to the next node. The list itself only stores the head.</p><h2>One design decision</h2><p>I kept a separate length counter instead of walking the list on every length check. Walking is O(n) and the counter is O(1), so the list stays fast when it grows. The trade-off is that every append and remove must update the counter, and I had to remember to change both places.</p><h2>One problem I met</h2><p>My first append method failed on an empty list because it walked from a head that did not exist yet. I added a guard clause for the empty case, then walked to the last node. After that the method worked for both cases.</p><p>I tested the list with four values and printed the contents after each change. The printed order matched the order I added values, so the pointers were correct.</p>',
      savedAt:'2026-12-05T21:18:00+08:00' },
    'a2:u5': { title:'Validating the Course Feedback Form',
      html:'<p>I validated the feedback form with three checks: a required name, an email pattern, and a rating between one and five.</p>',
      savedAt:'2026-12-08T20:15:00+08:00' }
  };

  return {
    users:users as DemoState["users"], courses:courses, assignments:assignments, submissions:submissions, sessions:sessions,
    notifications:notifications as DemoState["notifications"], audit:audit, drafts:drafts,
    progress:{ 'ss1':{ step:2, at:'2026-12-07T20:10:00+08:00' }, 'ss2':{ step:4, at:'2026-12-08T19:45:00+08:00' } },
    copies:{ 'ss2':{ code:'form.addEventListener("submit", function (event) {\n  event.preventDefault();\n  console.log("my own version");\n});', at:'2026-12-08T19:40:00+08:00' } },
    prefs:{ retention:'90', remember:true, consent:{ writingMonitor:true, replayAnalytics:true, emailDigest:false }, reducedMotion:false },
    ide:{ project:'p2', file:'app.js', language:'JavaScript',
      files:{
        p1:{ name:'Python · Linked list starter', language:'Python', active:'main.py',
          tree:[{path:'main.py'},{path:'README.md'},{path:'data/sample.csv'}],
          contents:{
            'main.py':'# Campus queue practice\n# Task: build a simple queue and print its contents.\n\nclass Node:\n    def __init__(self, value):\n        self.value = value\n        self.next = None\n\nclass Queue:\n    def __init__(self):\n        self.head = None\n        self.tail = None\n\n    def enqueue(self, value):\n        node = Node(value)\n        if self.head is None:\n            self.head = node\n            self.tail = node\n            return\n        self.tail.next = node\n        self.tail = node\n\n    def dequeue(self):\n        if self.head is None:\n            return None\n        value = self.head.value\n        self.head = self.head.next\n        return value\n\nqueue = Queue()\nqueue.enqueue("Jamie")\nqueue.enqueue("Sam")\nprint(queue.dequeue())\nprint(queue.dequeue())\n',
            'README.md':'# Campus queue practice\n\n1. Read the Node class.\n2. Finish the Queue methods.\n3. Print the removed values.\n\nRun with `python main.py` in the simulated terminal.\n',
            'data/sample.csv':'name,program\nJamie Reyes,BS Computer Science\nSam Flores,BS Computer Science\n'
          } },
        p2:{ name:'JavaScript · Form validation', language:'JavaScript', active:'app.js',
          tree:[{path:'app.js'},{path:'index.html'},{path:'styles.css'},{path:'README.md'}],
          contents:{
            'app.js':'// Form validation practice\n// Task: validate the name and email fields, then log the result.\n\nconst form = { name: "Jamie Reyes", email: "jamie@example.com" };\n\nfunction isEmail(value) {\n  return /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(value);\n}\n\nfunction validate(record) {\n  const errors = [];\n  if (!record.name.trim()) {\n    errors.push("Name is required");\n  }\n  if (!isEmail(record.email.trim())) {\n    errors.push("Enter a valid email address");\n  }\n  return errors;\n}\n\nconst errors = validate(form);\nconsole.log("Errors found: " + errors.length);\nconsole.log("Validation finished");\n',
            'index.html':'<!DOCTYPE html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Feedback form</title></head>\n<body>\n  <form id="feedback">\n    <label for="name">Name</label>\n    <input id="name" name="name">\n    <label for="email">Email</label>\n    <input id="email" name="email">\n    <button type="submit">Send</button>\n  </form>\n</body>\n</html>\n',
            'styles.css':'body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; margin: 0; padding: 24px; background: #f5f7fb; color: #1d2433; }\nform { display: grid; gap: 8px; max-width: 340px; background: #fff; border: 1px solid #e2e6ef; border-radius: 10px; padding: 16px; }\nlabel { font-size: 12px; font-weight: 600; }\ninput { padding: 8px 10px; border: 1px solid #cfd6e4; border-radius: 7px; font-size: 13px; }\ninput:focus { outline: 2px solid #2163e9; outline-offset: 1px; }\nbutton { padding: 9px 12px; border: 0; border-radius: 7px; background: #2163e9; color: #fff; font-weight: 600; cursor: pointer; }\nbutton:hover { background: #1a52c4; }\n',
            'README.md':'# Form validation practice\n\nValidate the seeded record, then print the number of errors.\nRun with `node app.js` in the simulated terminal.\n'
          } }
      }
    }
  };
}

