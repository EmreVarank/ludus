import type { StoryChoice } from './model';
import { touch, s, record, save, payoff, cost, possible, applyReward } from './rules';
import { told } from './ties';
import { icon, active, town, openPanel } from './game';
import { reputation } from './growth';
import { after, ordinary, tales } from './tales';

function todayStory() {
  if (s.follow && s.follow.day === s.day) return s.follow.id;
  return ordinary[(s.storyCount ?? s.day - 1) % ordinary.length];
}
function encounter() {
  return tales[todayStory()];
}
function square() {
  const [, story, pic, ...choices] = encounter();
  return (
    '<div class="postcard">' +
    icon(pic) +
    '</div><p class="quote">' +
    story +
    '</p><div class="tiles">' +
    choices
      .map(
        ([label, effect], i) =>
          '<button class="tile" data-do="event:' +
          i +
          '" ' +
          (possible(effect) ? '' : 'disabled') +
          '><strong>' +
          label +
          '</strong>' +
          (cost(effect) && '<small>' + cost(effect) + '</small>') +
          '</button>',
      )
      .join('') +
    '</div>' +
    reputation()
  );
}
function decide(i: number) {
  if (s.met === s.day || active !== 'square') return;
  const id = todayStory(),
    choice = encounter()[3 + i] as StoryChoice;
  if (!choice || !possible(choice[1])) return;
  const [label, effect, outcome, who] = choice;
  if (s.follow?.day !== s.day) s.storyCount = (s.storyCount ?? s.day - 1) + 1;
  s.follow = null;
  const next = after[id]?.[i];
  if (next != null) s.follow = { day: s.day + 1, id: next };
  const leveled = applyReward(effect);
  touch(who);
  s.met = s.day;
  s.news = { outcome, change: payoff(effect), leveled, ...(who && { felt: told(who).join(' · ') }) };
  record(tales[id][0] + ' · ' + label + ' · ' + outcome + ' ' + payoff(effect));
  save();
  town();
  openPanel('aftermath');
}

export { encounter, square, decide };
