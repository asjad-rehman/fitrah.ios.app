import { buildChapter, choose, cited, type Draft } from './build';
import { BUKHARI } from './bukhariText';
import { BOOK } from './morals';
import { RIYAD } from './riyadText';

const bukhari = cited('src-bukhari', BUKHARI);
const riyad = cited(BOOK, RIYAD);

/** Manners and character in ordinary settings. No rulings on contracts, food or family law. */
const DRAFTS: Draft[] = [
  {
    id: 'everyday-table',
    title: 'Three things at the table',
    objective: 'Name three table manners and who they were taught to.',
    play: [
      {
        title: 'A boy at his table',
        body: [
          "Umar ibn Abi Salamah was a boy in the Prophet's care, and his hand used to wander all over the dish. He was told three short things, and he says he ate that way ever after.",
        ],
        passage: riyad.table,
        note: 'If you cannot use your right hand, ask a scholar you trust. This is about good manners, not about making a meal hard.',
      },
      {
        kind: 'order',
        id: 'table-order',
        prompt: 'Put the three in the order he said them.',
        items: ['Say the name of God', 'Eat with your right hand', 'Eat from what is nearest'],
        takeaway: 'One for God, one for yourself, one for whoever shares the dish.',
      },
      {
        title: 'One dish, many hands',
        body: [
          "The third one makes most sense when everyone eats from the same plate. Reaching across means reaching through someone else's dinner.",
        ],
      },
      {
        kind: 'sort',
        id: 'table-sort',
        prompt: 'You are sharing a big plate. Good manners?',
        bins: ['Yes', 'Not quite'],
        items: [
          { label: 'Saying "Bismillah" first', bin: 0, why: 'It means "in the name of God".' },
          {
            label: 'Picking the best pieces from the far side',
            bin: 1,
            why: 'Eat from what is nearest.',
          },
          { label: 'Starting from your own edge', bin: 0, why: 'That is the third thing he said.' },
        ],
        takeaway: 'Small manners make room for other people.',
      },
      choose(
        'table-choose',
        'Which of the three is mostly about the people beside you?',
        'Eating from what is nearest to you.',
        [
          ['Eating from what is nearest', 'Yes. It leaves their side to them.'],
          ['Saying the name of God', 'That one turns you towards God.'],
          ['Using your right hand', 'That one is about your own habit.'],
        ],
      ),
    ],
    reviewerNote:
      'The background is from hadith 299 in the same book. Check the note about not being able to use the right hand.',
  },
  {
    id: 'everyday-fault',
    title: 'If you do not like it',
    objective: 'Explain what he did with food he did not want.',
    play: [
      {
        title: 'He just left it',
        body: ['Everyone gets served something they do not like. Here is what he did about it.'],
        passage: riyad.fault,
      },
      {
        kind: 'gap',
        id: 'fault-gap',
        prompt: 'Finish the sentence.',
        before: 'If he did not like it, he',
        after: '.',
        options: ['left it', 'sent it back', 'ate it anyway'],
        answer: 'left it',
        takeaway: 'No speech, no face, no fuss.',
      },
      {
        title: 'Someone cooked it',
        body: [
          'You are allowed not to like something. What he never did was run it down. Someone made it, and they may be listening.',
        ],
      },
      {
        kind: 'spot',
        id: 'fault-spot',
        prompt: 'The soup is far too salty. What fits?',
        statements: [
          {
            text: '"Thank you for making this." You eat the bread.',
            right: true,
            why: 'He left what he did not like, and said nothing against it.',
          },
          { text: '"Who put this much salt in?"', right: false, why: 'That is finding fault.' },
        ],
        takeaway: 'You can be honest about your appetite and kind about the cooking.',
      },
      choose(
        'fault-choose',
        'Does this mean you must eat everything you are given?',
        'He left food he did not like.',
        [
          ['No. You can leave it quietly', 'Yes. That is what he did himself.'],
          ['Yes, or you are being rude', 'No. He left it, and that was fine.'],
          ['Yes, but you may complain after', 'It is the other way round.'],
        ],
      ),
    ],
  },
  {
    id: 'everyday-honest',
    title: 'Say what is wrong with it',
    objective: 'Explain what brings blessing to a sale, and what wipes it out.',
    play: [
      {
        title: 'Before you shake hands',
        body: [
          'Most of us buy and sell something every week. This is about both sides of the counter.',
        ],
        passage: bukhari.honest,
        note: 'The schools differ on what "until they part" means in practice. For a real contract, ask someone qualified.',
      },
      {
        kind: 'match',
        id: 'honest-match',
        prompt: 'Match each one to what follows.',
        pairs: [
          { left: 'Telling the truth and making it clear', right: 'The sale is blessed' },
          { left: 'Lying and hiding things', right: 'The blessing is wiped out' },
          { left: 'Still standing together', right: 'Either one can change their mind' },
        ],
        takeaway: 'You can keep the money and still lose what was good in it.',
      },
      {
        title: 'Two things, not one',
        body: [
          'It asks for truth, and it asks for clarity. You can avoid lying and still stay quiet about the crack in the screen. The hadith wants you to mention it.',
        ],
      },
      {
        kind: 'sort',
        id: 'honest-sort',
        prompt: 'You are selling your old phone.',
        bins: ['Clear', 'Hiding something'],
        items: [
          {
            label: '"The battery only lasts until lunch"',
            bin: 0,
            why: 'They know what they are buying.',
          },
          {
            label: 'Photos that leave out the scratch',
            bin: 1,
            why: 'The photo is true. It still hides something.',
          },
          {
            label: '"Ask me anything about it"',
            bin: 0,
            why: 'You have opened the door to the truth.',
          },
          {
            label: '"I think it is fine" when you know it is not',
            bin: 1,
            why: 'That is not the truth either.',
          },
        ],
        takeaway: 'Ask what you would want to know if you were buying it.',
      },
      choose(
        'honest-choose',
        'Who does the hadith speak to?',
        'It names the buyer and the seller.',
        [
          ['Both sides', 'Yes. A buyer can hide things too.'],
          ['Only the seller', 'No. "If they are truthful" is about the two of them.'],
          ['Only shopkeepers', 'No. Anyone who sells something is a seller.'],
        ],
      ),
    ],
  },
  {
    id: 'everyday-easy',
    title: 'Easy to deal with',
    objective: 'Name three moments with money where you can be easy on someone.',
    play: [
      {
        title: 'A prayer for easy people',
        body: [
          'He asks God to have mercy on a certain kind of person. Not a rich one. An easy one.',
        ],
        passage: riyad.easy,
      },
      {
        kind: 'order',
        id: 'easy-order',
        prompt: 'Which three moments, in his order?',
        items: ['When selling', 'When buying', 'When asking for what you are owed'],
        takeaway: 'The third is the hardest, because by then you are in the right.',
      },
      {
        title: 'Being in the right',
        body: [
          'Someone owes you money. You may ask for it. The hadith is about how: gently, the way you would want to be asked.',
        ],
      },
      {
        kind: 'spot',
        id: 'easy-spot',
        prompt: 'A friend is late paying you back.',
        statements: [
          {
            text: '"No rush. Would the end of the month be easier?"',
            right: true,
            why: 'You still ask for what is yours, gently.',
          },
          {
            text: '"You owe me. Everyone should know that."',
            right: false,
            why: 'You may be right, but you are not being easy.',
          },
        ],
        takeaway: 'You can ask clearly and still be kind.',
      },
      choose(
        'easy-choose',
        'Does being "easy" mean you must give up what you are owed?',
        'The hadith pictures someone asking for it.',
        [
          ['No. It is about how you ask', 'Yes. "When he asks for what he is owed."'],
          ['Yes, always', 'No. It speaks about a person asking for their due.'],
          [
            'Yes, if they are a friend',
            'It does not say that. Choosing to is generous, not required here.',
          ],
        ],
      ),
    ],
  },
  {
    id: 'everyday-shepherd',
    title: 'Everyone is a shepherd',
    objective: 'Explain what it means to be asked about the people in your care.',
    play: [
      {
        title: 'What a shepherd does',
        body: [
          'Think of someone who counts their animals at sunset and goes back for the one that is missing.',
        ],
        passage: riyad.shepherd,
      },
      {
        kind: 'gap',
        id: 'shepherd-gap',
        prompt: 'Who is a shepherd?',
        before: '',
        after: 'is a shepherd.',
        options: ['Each of you', 'Only a leader', 'Only a parent'],
        answer: 'Each of you',
        takeaway: 'It opens and closes with everybody.',
      },
      {
        title: 'Asked, not obeyed',
        body: [
          'It would have been easy to make this about who is in charge. The hadith repeats a different thing: each one will be asked. The weight is on the person who holds the responsibility.',
        ],
      },
      {
        kind: 'sort',
        id: 'shepherd-sort',
        prompt: 'What would a shepherd do?',
        bins: ['A shepherd would', 'A shepherd would not'],
        items: [
          {
            label: 'Notice who has gone quiet',
            bin: 0,
            why: 'You cannot look after what you do not notice.',
          },
          {
            label: 'Say "that is not my problem"',
            bin: 1,
            why: 'The flock is exactly what they are asked about.',
          },
          {
            label: 'Use the flock for their own comfort',
            bin: 1,
            why: 'They are there for the flock.',
          },
          {
            label: 'Go back for the one who fell behind',
            bin: 0,
            why: 'One missing is one too many.',
          },
        ],
        takeaway: 'Care is what you will be asked about.',
      },
      choose(
        'shepherd-choose',
        'You have no children and manage nobody. Does this include you?',
        '"Each of you" leaves nobody out.',
        [
          [
            'Yes. Someone depends on you somehow',
            'Yes. A friend, a neighbour, a parent growing old.',
          ],
          [
            'No. It is for parents and leaders',
            'It names them as examples, and then says "each of you".',
          ],
          ['Only when you are older', 'It sets no age.'],
        ],
      ),
    ],
    reviewerNote:
      'The hadith names roles for men and women. Check the English, and whether the lesson should say more about them.',
  },
  {
    id: 'everyday-bite',
    title: 'Even one mouthful',
    objective: 'Explain how ordinary spending on family can count.',
    play: [
      {
        title: 'The smallest example',
        body: [
          "Sa'd was ill and thinking about how to give his wealth away. He was told that spending for God is rewarded, and then given an example nobody would have thought of.",
        ],
        passage: riyad.bite,
      },
      {
        kind: 'spot',
        id: 'bite-spot',
        prompt: 'What makes the spending count?',
        statements: [
          { text: 'Doing it for God.', right: true, why: '"Seeking God by it" is the condition.' },
          { text: 'How much it cost.', right: false, why: 'The example is a single mouthful.' },
        ],
        takeaway: 'The reason behind it weighs more than the amount.',
      },
      {
        title: 'Look at your week',
        body: [
          'Groceries. A bus fare for your sister. Medicine for your father. Most people would not call any of this charity. This hadith makes room for it.',
        ],
      },
      {
        kind: 'sort',
        id: 'bite-sort',
        prompt: 'Could it count, if it is done for God?',
        bins: ['It could', 'Not this'],
        items: [
          {
            label: 'Cooking dinner for your family',
            bin: 0,
            why: 'It is very close to the example itself.',
          },
          { label: "Paying a parent's bill", bin: 0, why: '"You will not spend anything..."' },
          {
            label: 'A gift given to show off',
            bin: 1,
            why: 'It was done to be seen, not for God.',
          },
        ],
        takeaway: 'You may already be doing it. What can change is why.',
      },
      choose(
        'bite-choose',
        'Why choose such a small example?',
        'If a mouthful counts, so does the rest.',
        [
          ['To show that nothing is too small', 'Yes. It goes as small as it can.'],
          [
            'Because food is the only thing that counts',
            'No. "You will not spend anything" covers everything.',
          ],
          ['To limit how much you give', 'No. It sets no limit here.'],
        ],
      ),
    ],
  },
  {
    id: 'everyday-mosque',
    title: 'Before you sit down',
    objective: 'Describe what the hadith asks of someone who walks into a mosque.',
    play: [
      {
        title: 'You have just walked in',
        body: [
          'You have taken your shoes off and found a place. There is one thing to do before you sit.',
        ],
        passage: riyad.mosque,
        note: 'The schools differ about certain times of day and about arriving during a sermon. Ask at your mosque.',
      },
      {
        kind: 'gap',
        id: 'mosque-gap',
        prompt: 'Finish the sentence.',
        before: 'Let him not sit until he has prayed',
        after: 'units.',
        options: ['two', 'four', 'ten'],
        answer: 'two',
        takeaway: 'Al-Nawawi calls this greeting the mosque.',
      },
      {
        title: 'If it is your first visit',
        body: [
          'You do not have to know how to pray to come and look. You can sit quietly at the back and watch. If you are not sure what to do, ask someone. Most people will be glad you came.',
        ],
      },
      {
        kind: 'order',
        id: 'mosque-visit-order',
        prompt: 'Put the visit in order.',
        items: ['Walk in', 'Pray two units', 'Sit down'],
        takeaway: 'First you greet the place, then you rest in it.',
      },
      choose(
        'mosque-visit-choose',
        'You come in and people are already praying together. What makes sense?',
        'Follow what the people there are doing, or ask.',
        [
          ['Join them, or wait at the back', 'Yes. Nobody needs you to work it out alone.'],
          ['Leave and come back when it is empty', 'There is no need. You are welcome now.'],
          ['Ask them to stop and explain', 'Wait until they finish. Then ask away.'],
        ],
      ),
    ],
    reviewerNote:
      'Check the note on times of day and sermons, the advice to first-time visitors, and the last question.',
  },
  {
    id: 'everyday-trip',
    title: 'Every trip counts',
    objective: 'Explain what is promised for the going itself.',
    play: [
      {
        title: 'There and back',
        body: ['This one is about the walk.'],
        passage: riyad.trip,
      },
      {
        kind: 'gap',
        id: 'trip-gap',
        prompt: 'How often?',
        before: 'God prepares a place of welcome for him',
        after: 'he goes.',
        options: ['each time', 'the first time', 'once a year'],
        answer: 'each time',
        takeaway: 'It is not used up by the first visit.',
      },
      {
        title: 'A place of welcome',
        body: [
          'The Arabic word here, nuzul, is what you prepare for a guest who is about to arrive. You set out to visit, and something is already being made ready for you.',
        ],
      },
      {
        kind: 'spot',
        id: 'trip-spot',
        prompt: 'Which one does it say?',
        statements: [
          {
            text: 'Going in the morning or the evening both count.',
            right: true,
            why: 'It names both, twice.',
          },
          {
            text: 'Only someone who goes every day is welcomed.',
            right: false,
            why: '"Each time he goes." It does not say how often that must be.',
          },
        ],
        takeaway: 'One visit is one welcome. You can start with one.',
      },
      choose(
        'trip-choose',
        'You have not been for a long time. What does this hadith say about your next visit?',
        'The promise is for each trip, not for a record of trips.',
        [
          ['A welcome is prepared for it', 'Yes. Nothing here asks where you have been.'],
          ['You must make up the ones you missed', 'It does not say that.'],
          ['It counts for less', 'No. "Each time."'],
        ],
      ),
    ],
    reviewerNote: 'Check the explanation of "nuzul" and the reassurance in the last question.',
  },
  {
    id: 'everyday-greet',
    title: 'People you do not know',
    objective: 'Explain the two habits he named when asked what is best.',
    play: [
      {
        title: 'What is best?',
        body: ['It is a huge question. You might expect a long answer.'],
        passage: riyad.greet,
      },
      {
        kind: 'match',
        id: 'greet-match',
        prompt: 'Match the habit to what it gives.',
        pairs: [
          { left: 'Feeding people', right: 'Something they need' },
          { left: 'Greeting those you know', right: 'Keeps you close' },
          { left: 'Greeting those you do not', right: 'Opens a door' },
        ],
        takeaway: 'Two habits, and both of them move towards someone.',
      },
      {
        title: 'The second half is the surprise',
        body: [
          'Most of us greet our friends. He adds the people you do not know. "Al-salamu alaykum" means "peace be upon you", and it is meant to travel beyond your own circle.',
        ],
      },
      {
        kind: 'sort',
        id: 'greet-sort',
        prompt: 'Does it fit his answer?',
        bins: ['Fits', 'Misses it'],
        items: [
          { label: 'Saying hello to the new person', bin: 0, why: '"Those you do not know."' },
          { label: 'Greeting only people from your group', bin: 1, why: 'He includes strangers.' },
          { label: 'Taking soup to someone', bin: 0, why: '"That you feed people."' },
        ],
        takeaway: 'You could do one of these before tonight.',
      },
      choose(
        'greet-choose',
        'What do both of his examples have in common?',
        'They are small, and they are for someone else.',
        [
          ['They reach out to other people', 'Yes. Both of them begin with you.'],
          ['They cost a lot', 'No. One of them costs nothing at all.'],
          ['They can be done alone', 'No. Both need another person.'],
        ],
      ),
    ],
    reviewerNote:
      'Scholars discuss greeting people of other faiths separately. Decide whether a note is needed.',
  },
  {
    id: 'everyday-rights',
    title: 'Five things we owe each other',
    objective: 'Name five everyday rights and spot them in a week.',
    play: [
      {
        title: 'Not favours',
        body: [
          'He does not call these kindnesses. The word is haqq: something the other person is owed.',
        ],
        passage: riyad.rights,
      },
      {
        kind: 'match',
        id: 'rights-match',
        prompt: 'Match the moment to what is owed.',
        pairs: [
          { left: '"Peace be upon you"', right: 'Return the greeting' },
          { left: 'They are ill', right: 'Visit them' },
          { left: 'They invite you', right: 'Accept' },
          { left: 'They sneeze and praise God', right: 'Pray for them' },
          { left: 'They have died', right: 'Follow the funeral' },
        ],
        takeaway: 'From a sneeze to a funeral, somebody is paying attention to you.',
      },
      {
        title: 'What they share',
        body: [
          'None of the five needs money or talent. All of them need you to notice. Someone who lives like this is very hard to leave lonely.',
        ],
      },
      {
        kind: 'spot',
        id: 'rights-spot',
        prompt: 'Why call them rights?',
        statements: [
          {
            text: 'Because the other person can expect them.',
            right: true,
            why: 'A right belongs to them, not to your mood.',
          },
          {
            text: 'Because you deserve thanks for doing them.',
            right: false,
            why: 'You are handing over what was already theirs.',
          },
        ],
        takeaway: 'It changes how a hospital visit feels.',
      },
      choose(
        'rights-choose',
        'A colleague from the mosque has been off sick for a week. Which of the five is waiting for you?',
        'Visiting someone who is ill.',
        [
          ['Visiting them', 'Yes. A message first is a kind way to ask if they would like it.'],
          ['Waiting until they are better', 'The right belongs to them while they are ill.'],
          ['Accepting an invitation', 'That is one of the five, but not this one.'],
        ],
      ),
    ],
    reviewerNote:
      'Another version in Muslim lists six. Check whether each of the five is a duty or recommended, which the schools discuss.',
  },
  {
    id: 'everyday-body',
    title: 'One body',
    objective: "Explain what the picture of a body says about other people's pain.",
    play: [
      {
        title: 'Think of a toothache',
        body: ['It is one small tooth, and the whole of you lies awake.'],
        passage: riyad.body,
      },
      {
        kind: 'gap',
        id: 'body-gap',
        prompt: 'Finish the picture.',
        before: 'When one part hurts, the rest answers with sleeplessness and',
        after: '.',
        options: ['fever', 'silence', 'anger'],
        answer: 'fever',
        takeaway: 'The rest of the body does not wait to be asked.',
      },
      {
        title: 'Three words for it',
        body: [
          'The hadith names love, mercy and care. Love is how you feel. Mercy is what you do when someone is hurt. Care is turning towards them before it comes to that.',
        ],
      },
      {
        kind: 'sort',
        id: 'body-sort',
        prompt: 'Is this how a body acts?',
        bins: ['One body', 'Separate parts'],
        items: [
          {
            label: "Losing sleep over someone else's trouble",
            bin: 0,
            why: 'That is the picture, word for word.',
          },
          {
            label: '"At least it is not us"',
            bin: 1,
            why: 'A hand does not say that about a foot.',
          },
          {
            label: 'Giving to people you will never meet',
            bin: 0,
            why: 'The whole body answers, near and far.',
          },
        ],
        takeaway: "Someone else's pain is allowed to keep you awake.",
      },
      choose(
        'body-choose',
        'News reaches you that people far away are suffering. What does the picture say?',
        'Distance does not stop a body from feeling it.',
        [
          ['Feel it, and answer how you can', 'Yes. A prayer, a gift, a message. Something.'],
          [
            'It is too far away to matter',
            'No. The whole body responds, not only the part next to it.',
          ],
          ['Feel guilty all the time', 'No. It describes mercy and care, not guilt.'],
        ],
      ),
    ],
    reviewerNote:
      'The distinctions between the three words are our own short paraphrase. Check them against the commentaries.',
  },
];

const built = buildChapter(DRAFTS, {
  stageId: 'stage-live',
  sourceIds: [BOOK],
  schoolScope: 'Shared across the Sunni schools; differences are noted',
  check: 'Check the Arabic against a printed edition, the draft English, and each explanation.',
});
export const everydayLessons = built.lessons;
export const everydayExercises = built.exercises;
export const everydayBeats = built.beats;
