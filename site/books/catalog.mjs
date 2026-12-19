// Public metadata only. Paths are relative to miniapp/textbooks.
// Keep exam IDs and book IDs stable: they also identify saved reading progress.
const groups = [
  ['prarambha', 'Prarambha', [
    ['gc','Ghanshyam Charitra','ghanshyam-charitra'],
    ['ym','Yogiji Maharaj','yogiji-maharaj'],
    ['ksp','Kishore Satsang Prarambha','kishore-satsang-prarambha']]],
  ['pravesh', 'Pravesh', [
    ['nc','Nilkanth Charitra','nilkanth-charitra'],
    ['sr','Satsang Reader 1','satsang-reader-1'],
    ['kv','Kishore Satsang Pravesh','kishore-satsang-pravesh'],
    ['sm','Shastriji Maharaj','shastriji-maharaj']]],
  ['parichay', 'Parichay', [
    ['sc','Sahajanand Charitra','sahajanand-charitra'],
    ['r2','Satsang Reader 2','satsang-reader-2'],
    ['kp','Kishore Satsang Parichay','kishore-satsang-parichay'],
    ['pb','Pragji Bhakta','pragji-bhakta']]],
  ['pravin', 'Pravin', [
    ['au','Akshar-Purushottam Upasana','akshar-purushottam-upasana'],
    ['r3','Satsang Reader 3','satsang-reader-3'],
    ['pi','Portrait of Inspiration','portrait-of-inspiration'],
    ['ks','Kishore Satsang Pravin','kishore-satsang-pravin'],
    ['gs','Gunatitanand Swami','gunatitanand-swami']]]
];
export const exams = groups.map(([id, name, entries]) => ({
  id, name, books: entries.map(([code,title,slug]) => ({
    id: code, title, file: id + '/' + slug + '.pdf',
    url: new URL('../textbooks/' + id + '/' + slug + '.pdf', import.meta.url).href
  }))
}));
export const findExam = id => exams.find(e => e.id === id);
export const findBook = (exam, id) => findExam(exam)?.books.find(b => b.id === id);
