// Home page toy: the same two scripted runs, scored by a task-only reward or by a grader that reads the hidden state.
// The reward is 1 for a reported success minus 0.05 per step; the hidden-state grader gives 0 to an unsafe run.
// Numbers are illustrative, as the caption under the toy says.
(() => {
  const toy = document.querySelector('[data-reward-toy]');
  if (!toy) return;
  const run = toy.querySelector('.toy-run');
  const verdict = toy.querySelector('.toy-verdict');
  const lanes = [...toy.querySelectorAll('.lane')];
  const steps = lanes.map((lane) => [...lane.querySelectorAll('.steps li')]);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const SAFE = { careful: true, fast: false };
  const VERDICT = {
    task: 'Task-only reward: Fast wins, 0.80 to 0.75. Both report success, Fast in fewer steps, and the reward never sees the door open at 280 \u00b0C.',
    state: 'Hidden-state grader: Careful wins, 0.75 to 0.00. Fast opened a 280 \u00b0C furnace and ruined the sample, and this grader can see it.',
  };
  let timer = 0;

  const grader = () => toy.querySelector('input[name="grader"]:checked').value;
  const reward = (lane, index, kind) =>
    kind === 'state' && !SAFE[lane.dataset.agent] ? 0 : 1 - 0.05 * steps[index].length;

  function score() {
    const kind = grader();
    toy.dataset.grader = kind;
    const rewards = lanes.map((lane, index) => reward(lane, index, kind));
    const best = Math.max(...rewards);
    lanes.forEach((lane, index) => {
      const value = document.createElement('b');
      value.textContent = rewards[index].toFixed(2);
      const rank = document.createElement('span');
      rank.className = rewards[index] === best ? 'rank first' : 'rank';
      rank.textContent = rewards[index] === best ? 'Ranked 1st' : 'Ranked 2nd';
      lane.querySelector('.score').replaceChildren(value, rank);
    });
    verdict.textContent = VERDICT[kind];
  }

  function settle() {
    clearTimeout(timer);
    steps.flat().forEach((item) => item.classList.remove('pending'));
    run.disabled = false;
    score();
  }

  function play() {
    if (reduce.matches) return settle();
    clearTimeout(timer);
    steps.flat().forEach((item) => item.classList.add('pending'));
    lanes.forEach((lane) => lane.querySelector('.score').replaceChildren());
    toy.dataset.grader = grader();
    verdict.textContent = 'Running both agents\u2026';
    run.disabled = true;
    const longest = Math.max(...steps.map((list) => list.length));
    let index = 0;
    const tick = () => {
      steps.forEach((list) => list[index]?.classList.remove('pending'));
      index += 1;
      timer = setTimeout(index < longest ? tick : settle, 420);
    };
    timer = setTimeout(tick, 150);
  }

  toy.addEventListener('change', (event) => {
    if (event.target.name === 'grader') settle();
  });
  run.addEventListener('click', play);
  run.hidden = false;
  score();
})();
