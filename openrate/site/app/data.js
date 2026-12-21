// Sample data for the /app mockup. Every person, email and number here is invented.
const TODAY = '2026-12-21';

const PRODUCTS = {
  Strength:   { name: 'Strength course', price: '$39' },
  'Race day': { name: 'Race day guide', price: '$19' },
  Pacing:     { name: 'Plan', price: '$12 a month' },
  Injury:     { name: 'Coaching', price: '$90 a month' }
};

// groups: [name, delivered, opens, clicks, replies]. Totals are computed from them.
const EMAILS = [
  { n: 41, date: '2026-11-25', topic: 'Strength', subject: 'Two lifts that fix a weak stride', preview: 'Ten minutes, twice a week.', link: 'The two lifts, drawn',
    test: 'A number in the subject', verdict: 'Keep', lesson: 'Numbers in the subject beat the 4 emails before by 3.1 points of opens.', state: 'To confirm', offer: 'None',
    groups: [['Fans', 296, 201, 38, 5], ['Readers', 861, 352, 19, 1], ['New', 41, 24, 3, 0]], links: [['The two lifts, drawn', 51], ['Strength course', 9]], unsub: 2, spam: 0, sales: 0, money: 0,
    body: ['Watch the last 2 km of any local race. Hips drop first, then the stride gets short.', 'Two lifts help: the split squat and the calf raise. Three sets of 8, twice a week, on easy days.', 'I drew both so you can copy them in your kitchen.'] },
  { n: 42, date: '2026-11-29', topic: 'Race day', subject: 'What to eat at 5 am', preview: 'Three breakfasts and the timing for each.', link: 'Race morning breakfasts',
    test: '3 links in place of 1', verdict: 'Stop', lesson: '3 links split the clicks. The main link got 14, half of its usual number.', state: 'Proven', offer: 'Race day guide',
    groups: [['Fans', 299, 187, 21, 2], ['Readers', 866, 338, 8, 0], ['New', 38, 20, 1, 0]], links: [['Race morning breakfasts', 14], ['Coffee timing', 9], ['Race day guide', 9]], unsub: 6, spam: 0, sales: 3, money: 57,
    body: ['The alarm rings at 5 am and the start is at 8. What goes on the plate?', 'Toast and honey, rice and a little salt, or oats if you have eaten them before a long run.', 'Try your breakfast on a training day first. Race morning is for things you already know.'] },
  { n: 43, date: '2026-12-02', topic: 'Injury', subject: 'Shorter steps, quieter knees', preview: 'A change you can feel in one run.', link: 'The 5% cadence test',
    test: 'Story as the first line', verdict: 'Keep', lesson: 'A story as the first line brought 6 replies, against 2 for the email before.', state: 'To confirm', offer: 'None',
    groups: [['Fans', 301, 199, 35, 6], ['Readers', 870, 349, 17, 0], ['New', 44, 25, 2, 0]], links: [['The 5% cadence test', 54]], unsub: 3, spam: 0, sales: 0, money: 0,
    body: ['A reader wrote to me in October. Every run past 40 minutes ended with a sore knee.', 'We changed one thing: her steps got 5% shorter. She counted them for one minute, then again.', 'If pain stays after two weeks, see a physio. For everyone else, here is the test.'] },
  { n: 44, date: '2026-12-06', topic: 'Strength', subject: 'Can you stand on one leg for 30 seconds?', preview: 'Shoes off. Start the timer.', link: 'The balance test',
    test: 'A question as the subject', verdict: 'Keep', lesson: 'Question subjects won for the 3rd time: 49.7% opened, against 46.9% for the 3 emails before.', state: 'Proven', offer: 'None',
    groups: [['Fans', 304, 219, 47, 7], ['Readers', 872, 358, 26, 2], ['New', 46, 30, 5, 0]], links: [['The balance test', 71], ['Strength course', 12]], unsub: 1, spam: 0, sales: 4, money: 156,
    body: ['Take your shoes off. Stand on your left leg and start a timer.', 'Running is a long line of single-leg landings. If you wobble at 12 seconds, each landing wobbles too.', 'Do the test, then hit reply with your two numbers. I read every one.'] },
  { n: 45, date: '2026-12-09', topic: 'Pacing', subject: 'Run your easy days slower', preview: 'The talk test takes 10 seconds.', link: 'Find your easy pace',
    test: '1 link in place of 2', verdict: 'Keep', lesson: '1 link kept every click in one place: 62 clicks and 5 new Plans.', state: 'To confirm', offer: 'Plan',
    groups: [['Fans', 306, 205, 39, 3], ['Readers', 877, 361, 20, 1], ['New', 49, 27, 3, 0]], links: [['Find your easy pace', 62]], unsub: 2, spam: 0, sales: 5, money: 60,
    body: ['Say this sentence out loud on your next run: "I could keep this up for another hour."', 'If you ran out of air before the end, slow down. Most of your week should pass that test.', 'Your easy pace is one minute of math away.'] },
  { n: 46, date: '2026-12-13', topic: 'Race day', subject: 'The 10 minutes before the start', preview: 'What to do in the start pen.', link: 'The start pen routine',
    test: 'Offer at the top', verdict: 'Stop', lesson: 'With the offer at the top, 9 people left. The usual number is 3.', state: 'To confirm', offer: 'Race day guide',
    groups: [['Fans', 309, 196, 28, 2], ['Readers', 880, 334, 11, 0], ['New', 51, 26, 2, 0]], links: [['The start pen routine', 27], ['Race day guide', 14]], unsub: 9, spam: 1, sales: 6, money: 114,
    body: ['The Race day guide is $19 until Sunday.', 'Ten minutes before the start, your legs are cold and your head is loud. Give both a job.', 'Two minutes of marching, four of leg swings, three short strides if there is room. Then breathe out, slowly.'] },
  { n: 47, date: '2026-12-16', topic: 'Strength', subject: 'Calves first, then speed', preview: 'Why the last 5 km hurt down there.', link: 'The 4-week calf plan',
    test: 'Reader quote as the first line', verdict: 'Keep', lesson: 'A reader quote as the first line brought 70 clicks. The 4 emails before averaged 59.', state: 'To confirm', offer: 'Strength course',
    groups: [['Fans', 312, 214, 45, 5], ['Readers', 884, 366, 21, 1], ['New', 52, 29, 4, 0]], links: [['The 4-week calf plan', 61], ['Strength course', 13]], unsub: 3, spam: 0, sales: 8, money: 312,
    body: ['"My calves give up at 15 km." I got this line four times in November.', 'Your calves take the load on each step. Train them slowly and heavy, and the last 5 km change.', 'Start with one set of 12 on a stair. The full 4 weeks are here.'] },
  { n: 48, date: '2026-12-20', topic: 'Pacing', subject: 'Will you run on Christmas day?', preview: 'A 20-minute plan for a full house.', link: 'The 20-minute run',
    test: 'A question as the subject', verdict: 'Settling', lesson: 'The numbers are still moving. The lesson arrives on 22 Dec.', state: '22 Dec', offer: 'None',
    groups: [['Fans', 312, 203, 40, 6], ['Readers', 886, 341, 18, 2], ['New', 55, 31, 4, 0]], links: [['The 20-minute run', 62]], unsub: 1, spam: 0, sales: 2, money: 24,
    body: ['The oven is on, your cousins land at noon and your shoes are by the door.', 'Twenty minutes is enough. Five easy, ten steady, five easy, and you are back before the coffee is cold.', 'Tell me: are you going out on the 25th?'] }
];

const RULES = [
  { id: 'question', verdict: 'Keep', text: 'Ask a question in the subject', proof: 'Won 3 of 3, emails 35, 39 and 44' },
  { id: 'links', verdict: 'Stop', text: 'Put 3 links in one email', proof: 'Lost 2 of 2, emails 36 and 42' },
  { id: 'onelink', verdict: 'Keep', text: 'One link, repeated once', proof: 'Won 2 of 3, needs 1 more win' }
];

// strip: last 8 emails, oldest first. r replied, c clicked, o opened, . sent and not opened, space = not on the list yet.
const CONTACTS = [
  { id: 'daniel', name: 'Daniel Okafor', email: 'daniel@example.com', strip: 'occo.oor', source: 'Podcast link', joined: '2026-04-12', country: 'United Kingdom', told: 'Trains for a first marathon', hour: '07:10', format: 'Drawings',
    owns: ['Injury'], since: '2026-05-03', spent: 720, renews: '3 Jan', lastOffer: '2026-11-04', partner: true, tags: ['marathon', 'coaching', 'urgent'],
    problem: true, summary: 'Coaching client for 7 months. Charged twice in December and waiting for an answer.',
    reply: { n: 48, text: 'I was charged twice for December. Can someone look at this?', need: 'A refund of $90', objection: 'None', mood: 'Annoyed', answered: false },
    next: 'Answer him', why: 'He wrote yesterday about a double charge.',
    draft: 'Hi Daniel,\n\nYou are right, December went through twice. I am sorry about that.\n\nThe second $90 is on its way back to your card. Is your long run still on Sunday?' },
  { id: 'ines', name: 'Ines Moreau', email: 'ines@example.com', strip: 'cooc.ocr', source: 'Page: weak calves', joined: '2026-08-19', country: 'France', told: 'Half marathon on 14 March', hour: '18:40', format: 'Step by step',
    owns: [], spent: 0, lastOffer: '2026-10-28', partner: true, tags: ['half marathon', 'calves', 'ready to buy'],
    summary: 'Clicked 3 strength emails, then asked where to start. Races on 14 March.',
    reply: { n: 48, text: 'I have a half on 14 March and my calves give up at 15 km. Where do I start?', need: 'Calf strength in 12 weeks', objection: 'None', mood: 'Motivated', answered: false },
    next: 'Offer the Strength course', why: '3 strength clicks, and a race in 12 weeks.',
    draft: 'Hi Ines,\n\n15 km is where calves send the bill. You have 12 weeks before 14 March, and that is enough.\n\nWeek 1 is a single exercise on a stair. The Strength course takes you from there to race week. Want the first session?' },
  { id: 'tomasz', name: 'Tomasz Wilk', email: 'tomasz@example.com', strip: 'ocoocc.r', source: 'Friend: Samir', joined: '2026-06-02', country: 'Poland', told: 'Runs with a club', hour: '06:25', format: 'Short',
    owns: ['Pacing'], since: '2026-09-03', spent: 48, renews: '3 Jan', lastOffer: '2026-11-29', partner: false, tags: ['10 km', 'club'],
    summary: 'On the Plan for 109 days. Broke 50 minutes on 10 km and told us.',
    reply: { n: 48, text: 'Ran my first 10 km under 50 minutes thanks to the plan. Next stop: Rotterdam!', need: 'A marathon goal', objection: 'None', mood: 'Happy', answered: false },
    next: 'Offer the Race day guide', why: 'He named his next race, and clicked race day twice.',
    draft: 'Hi Tomasz,\n\nUnder 50! What was the last kilometer like?\n\nRotterdam deserves a plan for the morning too. The Race day guide covers breakfast, the start pen and the first 5 km. Shall I send it over?' },
  { id: 'priya', name: 'Priya Raman', email: 'priya@example.com', strip: 'oooocorc', source: 'Page: easy pace', joined: '2026-07-30', country: 'India', told: 'Runs 3 times a week', hour: '21:15', format: 'Numbers',
    owns: [], spent: 0, lastOffer: '2026-10-07', partner: true, tags: ['objection: price', 'gym'],
    summary: 'Wants the Plan and finds $12 a month high on top of her gym.',
    reply: { n: 47, text: 'The plan looks right for me, but $12 a month on top of the gym is a lot.', need: 'A pacing plan', objection: 'Price', mood: 'Open', answered: true },
    next: 'Give a free first month', why: 'Price is her only objection. Last promo: 75 days ago.',
    draft: 'Hi Priya,\n\nI kept thinking about what you said on the price.\n\nTake January on me. If the Plan earns its place next to the gym, you stay. If it does not, one click and it stops.' },
  { id: 'marit', name: 'Marit Solberg', email: 'marit@example.com', strip: 'co.o....', source: 'Page: race calendar', joined: '2026-02-14', country: 'Norway', told: 'Unknown', hour: '12:05', format: 'Unknown',
    owns: [], former: 'Plan', spent: 60, lastOffer: '2026-11-08', partner: false, tags: ['former customer'],
    summary: 'Left the Plan in July. Has opened none of the last 4 emails.',
    next: 'Send the last chance email', why: '4 emails in a row without an open.',
    draft: 'Hi Marit,\n\nOpening this keeps you in. That is all it takes.\n\nI would love to know one thing: why did you join in February, and did you find it?' },
  { id: 'samir', name: 'Samir Haddad', email: 'samir@example.com', strip: 'oc.oocco', source: 'Page: race day', joined: '2026-05-21', country: 'Belgium', told: 'Two races a year', hour: '19:30', format: 'Drawings',
    owns: ['Strength'], since: '2026-10-12', spent: 39, lastOffer: '2026-11-29', partner: true, tags: ['referrer'],
    summary: 'Owns the Strength course. Keeps clicking race day links and brought Tomasz in.', next: 'Offer the Race day guide', why: '2 race day clicks.' },
  { id: 'luca', name: 'Luca Ferri', email: 'luca@example.com', strip: 'oooooooo', source: 'Newsletter swap', joined: '2026-09-15', country: 'Italy', told: 'Unknown', hour: '08:00', format: 'Unknown',
    owns: [], spent: 0, lastOffer: '2026-10-28', partner: false, tags: [],
    summary: 'Opens every email and has clicked on none of the last 8.', next: 'Ask 1 easy question', why: '8 opens, 0 clicks.' },
  { id: 'chloe', name: 'Chloe Bennett', email: 'chloe@example.com', strip: 'o..o.o..', source: 'Page: marathon', joined: '2026-10-05', country: 'Canada', told: 'Unknown', hour: '22:40', format: 'Unknown',
    owns: [], spent: 0, lastOffer: '2026-10-28', partner: true, tags: ['marathon'],
    summary: 'Opens 1 email in 3, late in the evening.', next: 'Keep sending', why: 'Last open: 13 Dec.' },
  { id: 'hannah', name: 'Hannah Weiss', email: 'hannah@example.com', strip: '       o', source: 'Page: first 5 km', joined: '2026-12-18', country: 'Germany', told: 'Starts running in January', hour: 'Unknown', format: 'Unknown',
    owns: [], spent: 0, partner: false, tags: ['beginner'],
    summary: 'Joined 3 days ago from the first 5 km page.', next: 'Ask what she trains for', why: 'She opened her first email.' },
  { id: 'yuki', name: 'Yuki Tanabe', email: 'yuki@example.com', strip: '........', source: 'Giveaway', joined: '2026-03-08', country: 'Japan', told: 'Unknown', hour: 'Unknown', format: 'Unknown',
    owns: [], spent: 0, lastOffer: '2026-06-10', partner: false, tags: ['giveaway'],
    summary: 'Came for a giveaway. No sign of life in 8 emails.', next: 'Rare offers only', why: 'No answer to the last chance email.' }
];

// 20 px versions of the covers, shown blurred while the real image loads.
const BLUR = {
"41": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/wAALCAAIABQBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/AOdjgaQjJCj1NadnaQxkNt3t6t2/CtI33kYQtjjNf//Z",
"42": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/wAALCAAIABQBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/AOX3R/3quWc+nxW9wt1CZZWH7ph/DVLcnr+lf//Z",
"43": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/wAALCAAIABQBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/AK39rXfpH+R/xpTq1zgEeX+R/wAaT+1rv0j/ACP+Nf/Z",
"44": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/wAALCAAIABQBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/AM97uNG2s4BqaOTdgg5FThuK/9k=",
"45": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/wAALCAAIABQBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/AFHiCH3z9acniKONs5Vh7imnxDETnP6V/9k=",
"46": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/wAALCAAIABQBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/AIXeq0l3HG2GcA+lPWUMoKnIPcV//9k=",
"47": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/wAALCAAIABQBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/AHL4iRQRuAz6rn+tIPEEPcmkPiCL/Jr/2Q==",
"48": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/wAALCAAIABQBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/AF/4SCEDIb8Ke3iOF1G5sEdsVGfEEXZv0Nf/2Q=="
};

// The list as it arrives, before openrate. Strings are contact ids, objects are addresses to clean.
const RAW = ['priya', 'yuki', 'ines', { email: 'ines.moreau@example.com', joined: '2026-09-02', issue: 'Duplicate', fix: 'Merge with Ines Moreau' }, 'luca', 'daniel', 'chloe', 'samir', { email: 'karl@exmaple.example', joined: '2026-07-11', issue: 'Bounced twice', fix: 'Remove from sends' }, 'marit', 'tomasz', 'hannah'];

// Decisions made by the qualifier. p is how clearly it prefers this answer, in percent.
const DECISIONS = [
  { id: 'd1', who: 'daniel', ask: 'Does he need an answer today?', tag: 'urgent', p: 97, from: 'I was charged twice for December.' },
  { id: 'd2', who: 'ines', ask: 'Is she ready to buy?', tag: 'ready to buy', p: 91, from: 'My calves give up at 15 km. Where do I start?' },
  { id: 'd3', who: 'priya', ask: 'Is price her objection?', tag: 'objection: price', p: 88, from: '$12 a month on top of the gym is a lot.' },
  { id: 'd4', who: 'tomasz', ask: 'Can we ask him for a testimonial?', tag: 'testimonial', p: 76, from: 'Ran my first 10 km under 50 minutes thanks to the plan.' },
  { id: 'd5', who: 'priya', ask: 'Would a free month change her mind?', tag: 'free month', p: 71, from: 'The plan looks right for me.' },
  { id: 'd6', who: 'daniel', ask: 'Is he about to cancel?', tag: 'may cancel', p: 58, from: 'Can someone look at this?' }
];

// 90 more invented people, compact: name | last 8 emails | source | joined | country | told us | hour | owns:since | last offer | partner emails | tags | reply email number, text, need, objection, mood
const MORE = `
Aisha Bello|cc.cocor|Page: weak calves|2026-05-11|Nigeria|First half marathon in May|06:40||2026-10-11|1|half marathon|48;Is the Strength course fine if I only have one pair of dumbbells?;Strength at home;Equipment;Curious
Ben Carter|oocooooo|Podcast link|2026-03-22|United States|Runs before work|05:50|Pacing:2026-06-14|2026-11-10|1|early runner|
Camille Roux|.o.oc.oc|Page: easy pace|2026-08-02|France|Back after a break of 2 years|20:15||2026-09-30|0|comeback|
Diego Alvarez|ocoo.coo|Friend: Lena|2026-06-19|Spain|Marathon in Valencia|07:30|Strength:2026-08-01|2026-11-20|1|marathon|
Elif Demir|o.......|Giveaway|2026-04-04|Turkey|Unknown|Unknown||2026-08-12|0|giveaway|
Fatima Zahra|coococoo|Page: marathon|2026-07-08|Morocco|Runs with her sister|18:20||2026-10-02|1|marathon, family|
George Papas|oo.oo.oo|Newsletter swap|2026-09-21|Greece|Unknown|09:10||2026-10-28|0||
Hana Kovac|ocrccocc|Page: sore knee|2026-02-27|Croatia|Coach of a school team|13:00|Injury:2026-09-10|2026-11-02|1|coach, team|43;The cadence test worked for 3 of my students. Can I share it with parents?;Material to share;None;Happy
Ivan Petrov|........|Page: race calendar|2026-01-30|Bulgaria|Unknown|Unknown||2026-06-10|0||
Jade Nguyen|c.cooc.o|Page: first 5 km|2026-10-01|Vietnam|First 10 km in April|21:40||2026-10-28|1|beginner|
Kwame Mensah|ooococoo|Podcast link|2026-05-29|Ghana|Runs trails on Sunday|06:15|Race day:2026-10-02|2026-11-29|1|trail|
Lena Fischer|cooccocr|Friend: Diego|2026-04-18|Germany|Under 1:45 on the half|19:05|Pacing:2026-07-01, Strength:2026-10-20|2026-12-02|1|half marathon, referrer|48;Yes! Out at 7 with my dad, then pancakes. Best plan I have paid for.;A spring race;None;Happy
Mateo Silva|o.oo.o..|Newsletter swap|2026-08-24|Portugal|Unknown|23:10||2026-10-28|0||
Nadia Haddou|oc.ooc..|Page: race day|2026-09-06|Algeria|10 km in Paris|12:30||2026-10-15|1|10 km|
Oscar Lind|ooo.....|Page: weak calves|2026-03-15|Sweden|Unknown|08:45|Strength:2026-04-22|2026-11-08|0|customer|
Paula Costa|cocooooc|Page: marathon|2026-06-30|Brazil|Marathon in Porto Alegre|05:30|Pacing:2026-08-15|2026-11-24|1|marathon|
Quentin Dubois|oooooo.o|Podcast link|2026-10-12|Belgium|Unknown|07:55|||0||
Rosa Marino|.co.coor|Page: sore knee|2026-05-07|Italy|Runs to clear her head|17:45||2026-09-20|1|knee|48;I would love coaching, but I travel 2 weeks a month. Does it still work?;Flexible coaching;Time;Open
Sven Olsen|o.o.o.o.|Newsletter swap|2026-07-19|Denmark|Unknown|10:20||2026-10-28|0||
Tara Singh|      oc|Page: easy pace|2026-12-12|India|First race in 2027|20:50||||beginner|
Umar Farooq|cc.coco.|Page: weak calves|2026-06-11|Pakistan|Plays football too|22:00||2026-10-09|1|football|
Valerie Blanc|oocooroo|Page: race day|2026-02-08|Switzerland|Trail runner, 52|06:55|Race day:2026-05-30, Injury:2026-10-05|2026-11-15|1|trail, coaching|46;The start pen routine calmed me down. First race without a sprint start!;Race calm;None;Happy
Will Turner|...o..o.|Giveaway|2026-05-02|Australia|Unknown|04:30||2026-08-12|0|giveaway|
Xenia Popova|occoccoo|Page: race calendar|2026-08-14|Romania|2 races in spring|18:10||2026-10-04|1|race day|
Yann Le Goff|co.oooo.|Friend: Ines|2026-09-28|France|Runs on the beach|11:15||2026-10-28|1||
Zoe Adams|c..o....|Page: first 5 km|2026-07-03|United Kingdom|Unknown|Unknown||2026-10-28|0|beginner|
Arjun Mehta|oooocooc|Page: easy pace|2026-04-26|India|Sub 4 hours marathon|05:45|Pacing:2026-05-20|2026-11-01|1|marathon|
Bianca Weber|ocoo.r.o|Podcast link|2026-06-06|Austria|Runs with a stroller|14:30||2026-10-06|0|parent|46;The offer at the top put me off a bit. I come for the drawings.;Drawings;Too many offers;Annoyed
Carlos Ruiz|      .o|Page: marathon|2026-12-11|Mexico|Marathon in 2027|07:20||||marathon|
Dina Aslan|cooo.oco|Page: weak calves|2026-07-25|Turkey|Returning after surgery|16:40||2026-10-12|1|comeback|
Erik Johansson|occrcooc|Friend: Lena|2026-01-19|Sweden|Club captain|06:05|Race day:2026-03-02, Pacing:2026-04-10|2026-11-18|1|club, captain|44;Left 41, right 19. Now the whole club is doing the test.;A plan for the club;None;Happy
Freya Lund|oo.....o|Newsletter swap|2026-10-19|Norway|Unknown|21:05|||0||
Gabriel Martin|o..co..o|Page: sore knee|2026-08-30|Canada|Runs on a treadmill|22:25||2026-10-28|1|treadmill|
Hiro Sato|cooco.cc|Page: race day|2026-03-29|Japan|Tokyo in March|05:20|Strength:2026-06-18|2026-10-30|1|marathon, Tokyo|
Isla Murray|oooooooo|Page: easy pace|2026-05-16|Ireland|Unknown|09:35||2026-10-28|0||
Jonas Beck|.c.oc...|Podcast link|2026-06-23|Germany|Triathlon|06:30||2026-09-14|1|triathlon|
Kira Novak|r.ococoo|Page: weak calves|2026-07-15|Czechia|Nurse, runs after night shifts|15:10||2026-10-03|1|night shift|41;I did both lifts in the break room. My colleagues joined in!;Short sessions;Time;Happy
Leo Santos|o.oocooo|Friend: Paula|2026-09-12|Brazil|Runs with Paula|05:35||2026-10-28|0||
Adele Fontaine|rocoo.oc|Page: easy pace|2026-02-27|France|Half marathon in April|06:25||2026-10-28|0|half marathon|41;Is there a version of the two lifts for a hotel room?;Travel workouts;Equipment;Curious
Bruno Keller|oo..oooo|Page: easy pace|2026-10-04|Switzerland|Half marathon in April|22:50||2026-09-20|0|half marathon|
Clara Jensen|.c......|Page: easy pace|2026-04-02|Denmark|Half marathon in April|07:20||2026-10-28|1|half marathon|
Dmitri Volkov|ocooooco|Page: weak calves|2026-09-23|Latvia|Runs at lunch|21:00||2026-08-12|0|lunch runner|
Emma Clarke|......oo|Page: weak calves|2026-10-10|United Kingdom|Runs twice a week|19:25||2026-10-28|0||
Farid Nasser|      oc|Podcast link|2026-12-12|Lebanon|Unknown|17:10|||0||
Greta Holm|oocorcoo|Newsletter swap|2026-04-03|Sweden|Runs at lunch|06:20|Pacing:2026-09-08|2026-11-29|1|lunch runner, customer|45;The talk test works. I ran 9 km without stopping!;A longer run;None;Happy
Hugo Perrin|..o...co|Podcast link|2026-06-01|France|First 10 km in spring|17:10||2026-10-15|0|10 km|
Ingrid Dahl|coco...o|Newsletter swap|2026-07-18|Norway|Unknown|07:30||2026-10-02|0||
Jorge Molina|      oo|Podcast link|2026-12-12|Chile|Runs at lunch|07:05|||1|lunch runner|
Karim Saidi|ooco....|Page: sore knee|2026-01-05|Tunisia|First 10 km in spring|20:25||2026-10-15|0|10 km|
Lucia Romano|      oc|Page: easy pace|2026-12-14|Italy|Runs with a club|22:40|||1|club|
Malik Johnson|ooccocor|Page: weak calves|2026-03-20|United States|Unknown|06:00|Strength:2026-11-03|2026-08-12|0|customer|48;Going out at 6. What comes after the 20 minutes?;A weekly plan;None;Motivated
Nina Petrovic|oooooooc|Page: first 5 km|2026-10-12|Serbia|First 10 km in spring|06:05||2026-10-15|0|10 km|
Owen Hughes|...oooc.|Newsletter swap|2026-03-17|United Kingdom|First 10 km in spring|08:40||2026-08-12|1|10 km|
Pilar Ortega|c.o.co.c|Page: first 5 km|2026-03-12|Spain|First 10 km in spring|08:40||2026-11-29|1|10 km|
Rafael Pinto|ooo.cooo|Page: first 5 km|2026-01-01|Portugal|Runs with a dog|12:35||2026-11-29|1|dog|
Sofia Lopez|cooro.oc|Page: marathon|2026-06-07|Argentina|Runs with a dog|21:45||2026-10-15|0|dog|44;Left 28, right 11. Is that bad?;Balance work;None;Curious
Theo Janssen|cocoocoo|Podcast link|2026-06-03|Netherlands|Unknown|18:35||2026-11-29|1||
Ulla Virtanen|ooooo.co|Newsletter swap|2026-06-05|Finland|Wants to run for an hour|20:10||2026-10-28|1||
Victor Ionescu|..oococc|Page: easy pace|2026-03-07|Romania|Runs twice a week|20:15|Race day:2026-07-04|2026-10-02|0|customer|
Wanda Kowalska|      .o|Page: race day|2026-12-11|Poland|Half marathon in April|17:35|||0|half marathon|
Ximena Rojas|.o.o..o.|Page: easy pace|2026-03-06|Colombia|Unknown|19:45||2026-09-20|0||
Yara Khalil|cooooooo|Page: marathon|2026-05-02|Egypt|Runs twice a week|06:40||2026-11-29|1||
Zack Miller|........|Page: first 5 km|2026-10-17|United States|Runs with a dog|Unknown||2026-10-28|1|dog|
Amara Diallo|occoccro|Page: marathon|2026-08-05|Senegal|Runs with a club|06:30||2026-10-15|1|club|47;The calf plan is hard to fit around two kids.;Short sessions;Time;Open
Boris Horvat|........|Page: weak calves|2026-04-22|Slovenia|Half marathon in April|Unknown||2026-10-02|0|half marathon|
Celine Girard|ccccoco.|Page: weak calves|2026-04-16|Canada|Runs twice a week|22:15|Pacing:2026-10-10|2026-09-20|1|customer|
Dario Conti|..o..oc.|Page: first 5 km|2026-09-15|Italy|Unknown|05:30||2026-10-15|1||
Esther Cohen|ocoooooo|Page: sore knee|2026-03-27|Israel|Unknown|22:20||2026-10-15|1||
Felix Bauer|c.o.oco.|Page: sore knee|2026-01-21|Austria|Unknown|12:05||2026-08-12|0||
Gloria Mwangi|cococcor|Podcast link|2026-03-20|Kenya|Runs at lunch|05:40|Strength:2026-05-12, Pacing:2026-08-01|2026-09-20|0|lunch runner, customer|48;Yes, 12 km with my group. We all read you now!;A plan for the group;None;Happy
Henrik Larsen|coooccco|Page: sore knee|2026-08-17|Denmark|Runs twice a week|07:20||2026-11-08|1||
Imani Brown|o.......|Page: easy pace|2026-01-24|United States|Unknown|20:15||2026-10-28|1||
Joon Park|      oo|Podcast link|2026-12-16|South Korea|Unknown|19:40|||0||
Katya Orlova|cooooccc|Podcast link|2026-03-02|Estonia|Unknown|07:00|Injury:2026-11-02|2026-11-29|1|customer|
Liam Byrne|oooocooc|Page: marathon|2026-05-02|Ireland|First 10 km in spring|07:10||2026-10-15|1|10 km|
Mina Farahani|o.......|Page: first 5 km|2026-04-02|Iran|Runs at lunch|08:25||2026-10-02|1|lunch runner|
Noah Schmidt|oo.oor.o|Page: sore knee|2026-09-21|Germany|Runs with a dog|08:40||2026-09-20|0|dog|46;Do I need the guide if I only race once a year?;Race day basics;Price;Open
Olga Marin|........|Podcast link|2026-10-02|Moldova|Unknown|Unknown||2026-10-15|1||
Pedro Alves|      oc|Page: race day|2026-12-16|Brazil|Unknown|21:30|||0||
Rina Watanabe|o.c.cooc|Podcast link|2026-02-17|Japan|Runs with a club|20:45|Race day:2026-09-19|2026-11-29|0|club, customer|
Simon Lefevre|oooocco.|Page: easy pace|2026-01-21|Belgium|Runs with a dog|22:15||2026-10-28|1|dog|
Talia Green|........|Page: weak calves|2026-09-03|Australia|Runs with a club|Unknown||2026-11-08|0|club|
Uma Reddy|      oc|Page: marathon|2026-12-16|India|First 10 km in spring|08:15|||0|10 km|
Vera Lang|.o.c.o.c|Page: marathon|2026-02-20|Germany|Marathon in autumn|17:20||2026-09-20|0|marathon|
Walid Mansour|o.o.ccoc|Newsletter swap|2026-03-23|Morocco|Runs twice a week|12:35|Strength:2026-09-25|2026-10-28|1|customer|
Yusuf Kaya|co.oc.oo|Page: sore knee|2026-07-07|Turkey|Runs with a dog|06:45||2026-09-20|1|dog|
Anita Desai|ooocoooc|Page: marathon|2026-08-16|India|Runs at lunch|05:10||2026-10-15|1|lunch runner|
Bastien Moulin|..co....|Page: first 5 km|2026-01-11|France|Unknown|17:30||2026-11-29|1||
Cora Evans|.ooooooc|Page: weak calves|2026-06-14|United States|Wants to run for an hour|12:00||2026-11-29|1||
Dennis Vos|.c......|Page: race day|2026-04-09|Netherlands|First 10 km in spring|20:25||2026-10-15|1|10 km|
`.trim().split('\n').map(l => {
  const [name, strip, source, joined, country, told, hour, owns, lastOffer, partner, tags, reply] = l.split('|'), own = owns ? owns.split(', ').map(o => o.split(':')) : [];
  const [n, text, need, objection, mood] = reply ? reply.split(';') : [], id = name.toLowerCase().replace(/ .*/, '');
  return { id, name, email: `${id}@example.com`, strip, source, joined, country, told, hour, format: { 0: 'Drawings', 1: 'Short', 2: 'Step by step', 3: 'Numbers' }[name.length % 4], own, owns: own.map(o => o[0]), since: own.length ? own[0][1] : undefined,
    lastOffer: lastOffer || undefined, partner: partner === '1', tags: tags ? tags.split(', ') : [], reply: text ? { n: +n, text, need, objection, mood, answered: true } : undefined };
});
RAW.splice(4, 0, ...MORE.slice(0, 13).map(c => c.id), { email: 'info@runclub.example', joined: '2026-04-30', issue: 'Shared inbox', fix: 'Ask for a personal address' });
RAW.splice(24, 0, ...MORE.slice(13, 26).map(c => c.id), { email: 'lena.f@example.com', joined: '2026-06-21', issue: 'Duplicate', fix: 'Merge with Lena Fischer' });
RAW.push(...MORE.slice(26).map(c => c.id));
RAW.splice(70, 0, { email: 'noah.schmidt@exmaple.example', joined: '2026-09-04', issue: 'Bounced twice', fix: 'Remove from sends' });
