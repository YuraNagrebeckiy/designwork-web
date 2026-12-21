// Адрес сервера Google Apps Script (Web App, заканчивается на /exec)
window.STUDIO_API = 'https://script.google.com/macros/s/AKfycbyS2UbVSa_ZYzQ5jf1ZfERW7j-B9e3bBD-cSgshETuMprVVOoCZE-k2x3f2USWcDV6h/exec';

// Быстрая загрузка: модули скачиваются одновременно, выполняются строго по порядку,
// экран скрыт и показывается один раз, когда всё готово (без промежуточных перерисовок).
// Порядок: features, members, touch, analyticsfit (обёртка над analytics), work, plan, fire, cal, ins, obj, keep, web, drive, files, mood, board,
// moodfix, ganttadd, supply, supplycat, supplyfix, supplydates, supply2x (патч поверх supply2: оплата, партнёрские, контакт), supplyfiles (файлы в комплектации), personal, sections, overview, hier, mobile, ui, final, harden, dialog, branch, secfix, newobj, newobj2, newobj3, smr, tpls, team, tplfix, smrlog, ganttlink, pspace, objtag (объект в скобках в «Моих задачах»), donechk, autoplan, dayadd, carry, gyear, gyedit, gtools, palette, lib, queue, busy, busyfix, gfold, team2, roles2, guide, keepui,
// smrpatch (загружает smrsec.js: строительно-монтажные работы, шапка подрядчика, выплаты; оплата идёт через этапы),
// smrsec2 (форма «Строительно-монтажные работы»: свой подрядчик или шаблон СМР, шапка, порядок строк Ганта по подрядчикам),
// preview (быстрый просмотр файлов без скачивания и окно PDF с кнопкой «Назад»),
// extra (выплаты и доп. соглашения подрядчика: единая форма выплаты этапа, план и факт оплаты, сумма и сроки доп. соглашений),
// plan2 (планирование на графике «Весь проект»: черновик сроков, связей и сумм, кнопка «Загрузить»),
// pdf2 (PDF СМР: окно предпросмотра, A4/A3, ориентация, один лист, Гант с «Сегодня»),
// pdf3 (PDF СМР: непрозрачное окно, вёрстка для телефона, печать через новое окно),
// gfit2 («Мои задачи»: неделя и месяц на всю ширину, подписи месяцев без наложений),
// unlink (форма задачи: кнопки ✕ у связей и «Убрать все связи» в поле «Идёт после»),
// payflow (выплаты: переплата/недоплата рядом с платежом в Ганте, зачёт в следующую позицию, вопрос в форме выплаты, строка «оплачено до позиции…», непрозрачная шапка подрядчика),
// dsbase (доп. соглашения: связь с основным этапом и справочная сумма этапа по договору, строка «по договору + доп. = итого»),
// plan3 (режим планирования: на весь экран, подзадачи пачкой, доп. соглашение в окне полосы),
// multi (форма «Новая задача»: «+ Добавить задачу», несколько задач за раз с названием и датами),
// ledger (учёт оплат подрядчика: журнал платежей клиента, баланс по договору и ДС, % выполнения этапов, план оплат вперёд),
// smrgicon (значок «смета загружена» у этапа в Ганте),
// supplysync (выбор фирмы в комплектации → этап «Комплектация поставок» в Стройке с задачами «Закуп» и «Доставка»).
(function () {
  var root = document.documentElement;
  root.classList.add('booting');
  var css = document.createElement('style');
  css.textContent = 'html.booting #content,html.booting #nav{visibility:hidden}';
  document.head.appendChild(css);
  var calm = document.createElement('link');
  calm.rel = 'stylesheet';
  calm.href = 'calm.css?v=' + Math.floor(Date.now() / 300000);
  document.head.appendChild(calm);
  var fix = document.createElement('link');
  fix.rel = 'stylesheet';
  fix.href = 'supply2fix.css?v=' + Math.floor(Date.now() / 300000);
  document.head.appendChild(fix);
  var files = ['features.js', 'members.js', 'touch.js', 'analyticsfit.js', 'work.js', 'plan.js', 'fire.js', 'cal.js', 'ins.js', 'obj.js', 'keep.js', 'web.js', 'drive.js', 'files.js', 'mood.js', 'board.js', 'moodfix.js', 'ganttadd.js', 'supply.js', 'supplycat.js', 'supplyfix.js', 'supplydates.js', 'supply2x.js', 'supplyfiles.js', 'personal.js', 'sections.js', 'overview.js', 'hier.js', 'mobile.js', 'ui.js', 'final.js', 'harden.js', 'dialog.js', 'branch.js', 'secfix.js', 'newobj.js', 'newobj2.js', 'newobj3.js', 'smr.js', 'tpls.js', 'team.js', 'tplfix.js', 'smrlog.js', 'ganttlink.js', 'pspace.js', 'objtag.js', 'donechk.js', 'autoplan.js', 'dayadd.js', 'carry.js', 'gyear.js', 'gyedit.js', 'gtools.js', 'palette.js', 'lib.js', 'queue.js', 'busy.js', 'busyfix.js', 'gfold.js', 'team2.js', 'roles2.js', 'guide.js', 'keepui.js', 'smrpatch.js', 'smrsec2.js', 'preview.js', 'extra.js', 'plan2.js', 'pdf2.js', 'pdf3.js', 'gfit2.js', 'unlink.js', 'payflow.js', 'dsbase.js', 'plan3.js', 'multi.js', 'ledger.js', 'smrgicon.js', 'supplysync.js'];
  var booting = true, pendingState = null, saved = null, finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    booting = false;
    try {
      if (pendingState) applyState(pendingState);
      else if (saved && !state) { state = saved; render(); }
      else if (state) render();
    } catch (e) {}
    root.classList.remove('booting');
  }
  window.addEventListener('load', function () {
    try {
      if (typeof state !== 'undefined' && state) { saved = state; state = null; }
      var realApply = applyState;
      applyState = function (s) {
        if (booting) { pendingState = s; return; }
        return realApply.apply(this, arguments);
      };
    } catch (e) {}
    var v = Math.floor(Date.now() / 300000), left = files.length;
    function done() { left--; if (left <= 0) finish(); }
    files.forEach(function (f) {
      var s = document.createElement('script');
      s.src = f + '?v=' + v;
      s.async = false;
      s.onload = done;
      s.onerror = done;
      document.body.appendChild(s);
    });
    setTimeout(finish, 12000);
  });
})();
