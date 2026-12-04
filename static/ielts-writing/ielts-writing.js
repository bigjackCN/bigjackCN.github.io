(function () {
  'use strict';

  var KEY = 'jk:ielts-writing';
  var LIMIT_MS = 60 * 60 * 1000;
  var fields = {
    topicOne: document.getElementById('topic-one'),
    topicTwo: document.getElementById('topic-two'),
    essayOne: document.getElementById('essay-one'),
    essayTwo: document.getElementById('essay-two')
  };
  var timer = document.getElementById('timer');
  var timerLabel = document.getElementById('timer-label');
  var state = { topicOne: '', topicTwo: '', essayOne: '', essayTwo: '', startedAt: null, deadline: null, finished: false };

  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') state = Object.assign(state, saved);
  } catch (e) {}

  fields.topicOne.value = state.topicOne || '';
  fields.topicTwo.value = state.topicTwo || '';
  fields.essayOne.value = state.essayOne || '';
  fields.essayTwo.value = state.essayTwo || '';

  function fitTopic(field) {
    field.style.height = 'auto';
    field.style.height = Math.max(74, field.scrollHeight) + 'px';
  }

  fitTopic(fields.topicOne);
  fitTopic(fields.topicTwo);

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function countWords(text) {
    var matches = text.trim().match(/\S+/gu);
    return matches ? matches.length : 0;
  }

  function updateCounts() {
    document.getElementById('count-one').textContent = countWords(fields.essayOne.value);
    document.getElementById('count-two').textContent = countWords(fields.essayTwo.value);
  }

  function updateTimer() {
    if (!state.deadline) {
      timer.textContent = '60:00';
      timerLabel.textContent = 'Enter both topics to begin';
      return;
    }
    var remaining = Math.max(0, state.deadline - Date.now());
    var seconds = Math.ceil(remaining / 1000);
    timer.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    if (seconds <= 300) timer.classList.add('is-low');
    if (remaining <= 0) {
      state.finished = true;
      timerLabel.textContent = 'Time is up';
      fields.essayOne.disabled = true;
      fields.essayTwo.disabled = true;
      persist();
    } else {
      timerLabel.textContent = 'Time remaining';
    }
  }

  function sync() {
    state.topicOne = fields.topicOne.value;
    state.topicTwo = fields.topicTwo.value;
    state.essayOne = fields.essayOne.value;
    state.essayTwo = fields.essayTwo.value;

    if (!state.startedAt && state.topicOne.trim() && state.topicTwo.trim()) {
      state.startedAt = Date.now();
      state.deadline = state.startedAt + LIMIT_MS;
    }
    var active = !!state.startedAt && !state.finished && state.deadline > Date.now();
    fields.essayOne.disabled = !active;
    fields.essayTwo.disabled = !active;
    updateCounts();
    updateTimer();
    persist();
  }

  [fields.topicOne, fields.topicTwo, fields.essayOne, fields.essayTwo].forEach(function (field) {
    field.addEventListener('input', sync);
  });
  [fields.topicOne, fields.topicTwo].forEach(function (field) {
    field.addEventListener('input', function () { fitTopic(field); });
  });

  document.getElementById('btn-download').addEventListener('click', function () {
    sync();
    var content = [
      'IELTS Writing Practice',
      '',
      'Essay 1 topic',
      fields.topicOne.value || '(No topic entered)',
      '',
      'Essay 1 response (' + countWords(fields.essayOne.value) + ' words)',
      fields.essayOne.value || '(No response written)',
      '',
      '----------------------------------------',
      '',
      'Essay 2 topic',
      fields.topicTwo.value || '(No topic entered)',
      '',
      'Essay 2 response (' + countWords(fields.essayTwo.value) + ' words)',
      fields.essayTwo.value || '(No response written)',
      ''
    ].join('\n');
    var blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'ielts-writing-' + new Date().toISOString().slice(0, 10) + '.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  });

  document.getElementById('btn-reset').addEventListener('click', function () {
    if ((state.startedAt || fields.topicOne.value || fields.topicTwo.value || fields.essayOne.value || fields.essayTwo.value) && !window.confirm('Reset the test and clear both essays?')) return;
    state = { topicOne: '', topicTwo: '', essayOne: '', essayTwo: '', startedAt: null, deadline: null, finished: false };
    fields.topicOne.value = '';
    fields.topicTwo.value = '';
    fitTopic(fields.topicOne);
    fitTopic(fields.topicTwo);
    fields.essayOne.value = '';
    fields.essayTwo.value = '';
    timer.classList.remove('is-low');
    sync();
    fields.topicOne.focus();
  });

  if (state.deadline && Date.now() >= state.deadline) state.finished = true;
  sync();
  window.setInterval(updateTimer, 250);
})();
