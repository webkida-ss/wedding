// Sample bindings. Replace this file along with the markup if the final design has its own UI.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const labels = {
    ja: {
      date: '2027年4月11日（日）', venue: 'ソンブルイユ', reply: '出欠を回答する', review: '回答を確認・変更する',
      greeting: '私たちの結婚式にご招待いたします', welcome: 'お会いできることを楽しみにしています',
      question: 'ご出欠をお知らせください', yes: 'ご出席', no: 'ご欠席',
      allergy: '食物アレルギー（任意）', dietNote: 'お食事の手配のため会場に共有します。ない場合は空欄で結構です。',
      message: '新郎新婦へのメッセージ（任意）', back: '招待状を見る', save: '回答を送信する',
      saving: '送信しています…', update: '変更を保存する', cancel: '変更を取り消す', edit: '回答を変更する',
      saved: 'ご回答ありがとうございました', previous: '回答を受け付けています', retry: 'もう一度読み込む',
      loading: '招待状を確認しています…', invalid: 'ご案内した専用リンクから開いてください。\n開けない場合は新郎新婦にご連絡ください。',
      unavailable: '招待状を確認できませんでした。しばらくしてからもう一度お試しください。',
      uncertain: '保存を確認できませんでした。入力内容はそのままで、もう一度送信してください。',
      closed: 'ご回答の受付を終了しました。変更がある場合は新郎新婦にご連絡ください。',
      conflict: '別の画面から回答が変更されました。最新の回答を読み込んでください。',
      input: '入力内容と文字数をご確認ください。', clear: '欠席に変更すると食物アレルギーの記入内容は削除されます。'
    },
    en: {
      date: 'Sunday, April 11, 2027', venue: 'Sombreuil', reply: 'RSVP', review: 'View or change your RSVP',
      greeting: 'We would love for you to join us at our wedding.', welcome: 'We look forward to celebrating with you.',
      question: 'Will you be joining us?', yes: 'Attending', no: 'Unable to attend',
      allergy: 'Food allergies (optional)', dietNote: 'We’ll share this with the venue to plan your meal. Leave blank if none.',
      message: 'Message to the couple (optional)', back: 'View invitation', save: 'Send RSVP',
      saving: 'Sending…', update: 'Save changes', cancel: 'Cancel changes', edit: 'Change RSVP',
      saved: 'Thank you for your reply', previous: 'We’ve received your reply', retry: 'Reload invitation',
      loading: 'Checking your invitation…', invalid: 'Please use your personal invitation link.\nIf it doesn’t open, please contact the couple.',
      unavailable: 'We couldn’t load your invitation. Please try again in a moment.',
      uncertain: 'We couldn’t confirm your reply. Please submit the same details again.',
      closed: 'The RSVP deadline has passed. Please contact the couple if your plans change.',
      conflict: 'Your reply has changed on another device. Please reload to see your latest RSVP.',
      input: 'Please check your answers and their length.', clear: 'Declining will remove your saved food allergy information.'
    }
  };
  const form = $('form');
  const locale = new URLSearchParams(location.search).get('lang');
  let language = ['ja','en'].includes(locale) ? locale : null;
  let guest, saved = false, sending = false, notice = 'loading', warning = '';
  const lang = () => language || guest?.language || (navigator.language.startsWith('ja') ? 'ja' : 'en');
  const dest = path => RSVP.link(path + (language ? '?lang=' + language : ''));

  function render() {
    const l = lang(), t = labels[l];
    document.documentElement.lang = l;
    $('language').textContent = l === 'ja' ? 'English' : '日本語';
    $('language').lang = l === 'ja' ? 'en' : 'ja';
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t[el.dataset.i18n]; });
    $('notice').textContent = notice ? t[notice] : '';
    $('notice').hidden = !notice;
    $('retry').hidden = !['conflict', 'unavailable'].includes(notice);
    $('guest').hidden = !!notice;
    if (notice || !guest) return;
    $('name').textContent = l === 'ja' ? guest.name + ' 様' : 'Dear ' + guest.name + ',';
    const due = new Date(guest.deadline + 'T00:00:00+09:00').toLocaleDateString(l === 'ja' ? 'ja-JP' : 'en-US',
      { timeZone: 'Asia/Tokyo', month: 'long', day: 'numeric', year: 'numeric' });
    $('deadline').textContent = l === 'ja' ? '返信期限　' + due + '（日本時間）' : 'Please reply by ' + due + ' (Japan time)';
    if (!form) {
      $('reply').href = dest('rsvp/');
      $('reply').textContent = guest.attendance ? t.review : t.reply;
      return;
    }
    $('invitation').href = dest('../');
    $('confirmation').textContent = saved ? t.saved : t.previous;
    $('current').textContent = t[guest.attendance] || '';
    $('fields').disabled = sending;
    $('cancel').hidden = !guest.attendance;
    $('send').textContent = sending ? t.saving : guest.attendance ? t.update : t.save;
    $('diet').hidden = form.elements.attendance.value !== 'yes';
    const note = warning || (guest.allergy && form.elements.attendance.value === 'no' ? 'clear' : '');
    $('warning').textContent = t[note] || '';
    $('warning').hidden = !note;
  }

  function showGuest(result) {
    guest = result;
    notice = '';
    warning = '';
    if (form) {
      form.hidden = !!guest.attendance;
      $('receipt').hidden = !guest.attendance;
      form.reset();
      form.elements.attendance.value = guest.attendance;
      $('allergy').value = guest.allergy;
      $('message').value = guest.message;
    }
    render();
  }

  function problem(error) {
    notice = ['closed', 'invalid', 'conflict'].includes(error.code) ? error.code : 'unavailable';
    if (error.language && !language) language = error.language;
    guest = null;
    if (form) form.reset();
    render();
    $('notice').focus();
  }

  async function load() {
    notice = 'loading';
    render();
    try { showGuest(await RSVP.read()); } catch (e) { problem(e); }
  }
  $('language').onclick = () => { language = lang() === 'ja' ? 'en' : 'ja'; render(); };
  $('retry').onclick = load;
  // Never keep another guest's form on screen after navigating between fragments or restoring history.
  window.addEventListener('hashchange', () => location.reload());
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  if (form) {
    form.onchange = () => { warning = ''; render(); };
    $('edit').onclick = () => {
      form.hidden = false;
      $('receipt').hidden = true;
      form.querySelector(':checked').focus();
    };
    $('cancel').onclick = () => { showGuest(guest); $('edit').focus(); };
    form.onsubmit = async e => {
      e.preventDefault();
      if (sending || !guest) return;
      const attendance = form.elements.attendance.value;
      const data = { attendance, revision: guest.revision, message: $('message').value,
        allergy: attendance === 'yes' ? $('allergy').value : '' };
      sending = true;
      warning = '';
      render();
      try {
        const result = await RSVP.save(data);
        saved = true;
        showGuest(result);
        $('confirmation').focus();
      } catch (error) {
        if (['invalid', 'closed', 'conflict'].includes(error.code)) problem(error);
        else warning = error.code === 'input' ? 'input' : 'uncertain';
      } finally { sending = false; render(); }
    };
  }
  load();
})();
