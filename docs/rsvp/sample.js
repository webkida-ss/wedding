(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const form = $('form');
  let guest = null;
  let sending = false;

  function showDiet() {
    const attending = form.elements.attendance.value === 'yes';
    $('diet').hidden = !attending;
    $('warning').hidden = attending || !guest?.allergy;
    $('warning').textContent = '欠席に変更すると食物アレルギーの記入内容は削除されます。';
  }
  function edit() {
    form.reset();
    $('name').setCustomValidity('');
    $('name').value = guest?.name ?? '';
    form.elements.attendance.value = guest?.attendance ?? '';
    $('allergy').value = guest?.allergy ?? '';
    $('message').value = guest?.message ?? '';
    $('cancel').hidden = !guest;
    $('send').textContent = guest ? '変更を保存する' : '回答を送信する';
    $('receipt').hidden = true;
    form.hidden = false;
    showDiet();
  }
  function receipt(saved) {
    form.hidden = true;
    $('receipt').hidden = false;
    $('confirmation').textContent = saved ? 'ご回答ありがとうございました' : '回答を受け付けています';
    $('current').textContent = guest.name + ' 様　' + (guest.attendance === 'yes' ? 'ご出席' : 'ご欠席');
    if (saved) $('confirmation').focus();
  }
  function problem(error) {
    form.hidden = $('receipt').hidden = true;
    $('retry').hidden = error.code === 'closed';
    $('notice').textContent = ({
      closed: 'ご回答の受付を終了しました。変更は新郎新婦にご連絡ください。',
      conflict: '回答が更新されています。最新の回答を読み込んでください。',
      invalid: '回答を確認できませんでした。新郎新婦にご連絡ください。'
    })[error.code] || '回答フォームを開けませんでした。しばらくしてからもう一度お試しください。';
    $('notice').focus();
  }
  async function load() {
    form.hidden = $('receipt').hidden = $('retry').hidden = true;
    $('notice').textContent = '受付状況を確認しています…';
    if (location.protocol === 'file:') {
      $('notice').textContent = 'プレビューのため送信できません。';
      edit();
      $('send').disabled = true;
      return;
    }
    try {
      const result = await RSVP.load();
      guest = result.guest ?? null;
      const due = new Date(result.deadline + 'T00:00:00+09:00').toLocaleDateString('ja-JP',
        { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'long', day: 'numeric' });
      $('deadline').textContent = '返信期限　' + due + '（日本時間）';
      $('notice').textContent = '';
      if (guest) receipt(false);
      else edit();
    } catch (e) { problem(e); }
  }

  $('name').oninput = () => $('name').setCustomValidity('');
  form.onchange = showDiet;
  $('retry').onclick = load;
  $('cancel').onclick = () => { receipt(false); $('edit').focus(); };
  $('edit').onclick = () => { edit(); $('name').focus(); };
  $('another').onclick = () => {
    if (!confirm('別の方の回答を新しく登録します。今の回答はこのタブから変更できなくなります。よろしいですか？')) return;
    RSVP.forget();
    guest = null;
    edit();
    $('name').focus();
  };
  form.onsubmit = async e => {
    e.preventDefault();
    if (sending || location.protocol === 'file:') return;
    const name = $('name').value.trim();
    if (!name) {
      $('name').setCustomValidity('お名前をご記入ください。');
      $('name').reportValidity();
      return;
    }
    const attendance = form.elements.attendance.value;
    const data = { name, attendance, revision: guest?.revision ?? 0, message: $('message').value,
      allergy: attendance === 'yes' ? $('allergy').value : '' };
    $('warning').hidden = true;
    sending = $('fields').disabled = true;
    $('send').textContent = '送信しています…';
    try {
      guest = (await RSVP.save(data)).guest;
      receipt(true);
    } catch (error) {
      if (['invalid', 'closed', 'conflict'].includes(error.code)) problem(error);
      else {
        $('warning').textContent = error.code === 'input' ? '入力内容と文字数をご確認ください。' :
          '保存を確認できませんでした。入力内容はそのままで、もう一度送信してください。';
        $('warning').hidden = false;
      }
    } finally {
      sending = $('fields').disabled = false;
      $('send').textContent = guest ? '変更を保存する' : '回答を送信する';
    }
  };
  window.addEventListener('pageshow', e => { if (e.persisted) load(); });
  load();
})();
