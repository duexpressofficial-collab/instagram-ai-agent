const copy = {
 tg: {human:'Дархости шумо ба оператор супорида шуд. Лутфан интизор шавед.', booking:'Барои дархости брон ном, хидмат ва вақтро дар як паём фиристед. Маълумоти ҳассос нафиристед.', saved:'Дархости шумо сабт шуд. Оператор барои тасдиқ бо шумо тамос мегирад.', fallback:'Салом! Барои маълумоти дақиқ ёрии операторро пурсед, ё «брон» нависед.', faq:'Маълумоти хидматҳо ҳанӯз танзим нашудааст. Барои тафсилот операторро пурсед.'},
 ru: {human:'Ваш запрос передан оператору. Пожалуйста, ожидайте.', booking:'Для заявки на запись отправьте имя, услугу и желаемое время одним сообщением. Не отправляйте конфиденциальные данные.', saved:'Заявка сохранена. Оператор свяжется с вами для подтверждения.', fallback:'Здравствуйте! Напишите «оператор» для помощи или «запись» для заявки.', faq:'Информация об услугах ещё не настроена. Уточните у оператора.'}
};
export async function respond(store, sender, text, ai, faq = []) {
  const old = store.get(sender), t = text.trim(), low = t.toLowerCase();
  const lang = /[іїёыэъщ]/i.test(t) || /запис|оператор|цен|привет|услуг/i.test(t) ? 'ru' : /[ҷқғӯҳӣ]/i.test(t) || /салом|нарх|брон/i.test(t) ? 'tg' : old.language;
  const c = copy[lang];
  if (old.state === 'human') return null;
  if (/оператор|одам|инсон|менеджер|человек|human/i.test(low)) { store.set(sender,'human',lang); return c.human; }
  if (old.state === 'booking') { store.lead(sender,t.slice(0,1000)); store.set(sender,'human',lang); return c.saved; }
  if (/брон|запис|booking/i.test(low)) { store.set(sender,'booking',lang); return c.booking; }
  store.set(sender,'bot',lang);
  const match = faq.find(f => f.keywords.some(k => low.includes(k.toLowerCase())));
  if (match) return match.answers[lang] || c.faq;
  return await ai(t,lang,faq) || c.fallback;
}
