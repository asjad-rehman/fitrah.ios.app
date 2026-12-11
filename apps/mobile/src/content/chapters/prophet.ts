import type { SourceRecord } from '../contracts';
import { buildChapter, choose, cited, type Draft } from './build';
import { BUKHARI } from './bukhariText';
import { BOOK } from './morals';
import { QURAN } from './quranText';
import { RIYAD } from './riyadText';

/** Shared by the Prophet's life, the Quran and Everyday life. */
export const bukhariSources: SourceRecord[] = [
  {
    id: 'src-bukhari',
    type: 'hadith',
    work: "Sahih al-Bukhari, by Muhammad ibn Isma'il al-Bukhari (d. 256 AH)",
    locator:
      'Book and number shown on each quote, as numbered on Arabic Wikisource, opened 11 December 2026. Other editions number the same hadith differently. Compared word for word with a printed edition through Qaf the same day.',
    translationAttribution: 'Sabilo draft English. Not reviewed.',
    license: 'Classical text, public domain',
    url: 'https://ar.wikisource.org/wiki/صحيح_البخاري',
    verificationStatus: 'pending_verification',
  },
];

const bukhari = cited('src-bukhari', BUKHARI);
const riyad = cited(BOOK, RIYAD);
const quran = cited('src-quran-text', QURAN);

/**
 * Scenes from the Prophet's life, told only from the narrations quoted. Never draw
 * him, his companions or angels, and never put words in anyone's mouth.
 */
const DRAFTS: Draft[] = [
  {
    id: 'prophet-cave',
    title: 'The cave of Hira',
    objective: 'Retell how the first words of the Quran came.',
    play: [
      {
        title: 'A place to be alone',
        body: [
          'Aisha tells this story. He had come to love being alone. He would go to a cave called Hira and worship there for nights at a time, then go home to Khadija for more food.',
        ],
        passage: bukhari.read,
      },
      {
        kind: 'order',
        id: 'cave-order',
        prompt: 'Put that night in order.',
        items: [
          'He is alone in the cave',
          'The angel says, "Read"',
          'Three times he answers that he does not read',
          'The first verses come',
        ],
        takeaway: 'The same command, the same honest answer, and then the words.',
      },
      {
        title: 'Then these words',
        body: ['After the third time, the angel recited this.'],
        passage: quran.iqra,
      },
      {
        kind: 'gap',
        id: 'cave-gap',
        prompt: 'What is the first word?',
        before: '"',
        after: ' in the name of your Lord who created."',
        options: ['Read', 'Fight', 'Wait'],
        answer: 'Read',
        takeaway: 'It begins with reading, spoken to someone who had just said he does not read.',
      },
      choose('cave-choose', 'How did he come home?', 'The story does not hide how heavy it was.', [
        [
          'Shaken, asking to be covered up',
          'Yes. His heart was trembling, and he said, "Cover me, cover me."',
        ],
        ['Calm, as if nothing had happened', 'No. Aisha says his heart was trembling.'],
        ['Proud, telling everyone he met', 'No. He went straight home to Khadija.'],
      ]),
    ],
  },
  {
    id: 'prophet-khadija',
    title: 'What Khadija said',
    objective: 'Explain why Khadija was sure.',
    play: [
      {
        title: 'The first person he told',
        body: [
          'He told Khadija what had happened and said he was afraid for himself. This was her answer.',
        ],
        passage: bukhari.khadija,
      },
      {
        kind: 'sort',
        id: 'khadija-sort',
        prompt: 'Is it on her list?',
        bins: ['She said it', 'She did not'],
        items: [
          { label: 'He keeps family ties', bin: 0, why: 'It is the first thing she names.' },
          { label: 'He welcomes guests', bin: 0, why: '"You welcome the guest."' },
          { label: 'He is rich', bin: 1, why: 'She speaks about what he gives, not what he owns.' },
          {
            label: 'He helps when trouble comes',
            bin: 0,
            why: 'She ends with this one.',
          },
          { label: 'People admire him', bin: 1, why: 'She never mentions what others think.' },
        ],
        takeaway: 'Everything on her list is something he did for other people.',
      },
      {
        title: 'A warning',
        body: [
          'She took him to her cousin Waraqa, an old man who knew the earlier scriptures. Waraqa said, "I wish I could be alive when your people drive you out."',
          'He asked, "Will they drive me out?" Waraqa said yes. No one had ever brought something like this without being opposed.',
        ],
      },
      {
        kind: 'spot',
        id: 'khadija-spot',
        prompt: 'What made her so sure?',
        statements: [
          {
            text: 'She knew how he treated people.',
            right: true,
            why: 'Her whole answer is a list of things she had seen him do.',
          },
          {
            text: 'She had seen the angel herself.',
            right: false,
            why: 'The story never says that. She answers from what she knows of him.',
          },
        ],
        takeaway: 'Years of small kindness were the evidence.',
      },
      choose(
        'khadija-choose',
        'A friend comes to you frightened. What did Khadija do that you could do?',
        'She listened, then reminded him who he was.',
        [
          ['Remind them of the good you know in them', 'Yes. That is exactly how she answered.'],
          ['Tell them to stop worrying', 'She did more. She gave him reasons.'],
          ['Tell other people about it', 'No. She took him to one person who could help.'],
        ],
      ),
    ],
  },
  {
    id: 'prophet-safa',
    title: 'One question on a hill',
    objective: 'Explain what the people of Makkah admitted before they refused.',
    play: [
      {
        title: 'He calls the clans',
        body: [
          'He was told to warn his closest relatives. So he climbed the hill of al-Safa and called the clans of Quraysh by name. Anyone who could not come sent someone to find out what it was.',
        ],
        passage: bukhari.safa,
      },
      {
        kind: 'gap',
        id: 'safa-gap',
        prompt: 'Finish their answer.',
        before: 'We have never known you to say anything but',
        after: '.',
        options: ['the truth', 'a warning', 'poetry'],
        answer: 'the truth',
        takeaway: 'They said this before they heard what he had to tell them.',
      },
      {
        title: 'Then he told them',
        body: [
          'He said he was warning them of something severe ahead. His uncle Abu Lahab cursed him and asked, "Is this why you gathered us?"',
        ],
      },
      {
        kind: 'order',
        id: 'safa-order',
        prompt: 'Put the morning in order.',
        items: [
          'He calls the clans from the hill',
          'He asks whether they would believe him',
          'They say he has only ever told the truth',
          'He warns them, and his uncle turns on him',
        ],
        takeaway: 'What changed was the message, not the man.',
      },
      choose(
        'safa-choose',
        'Why ask about horsemen first?',
        'They had to say what they already knew about him.',
        [
          [
            'So they would say out loud that they trust him',
            'Yes. Their own answer becomes part of the story.',
          ],
          ['Because an army was coming', 'No. He asks "if I told you". It is an example.'],
          ['To frighten them', 'He does warn them, but the question is about trust.'],
        ],
      ),
    ],
  },
  {
    id: 'prophet-mountains',
    title: 'The hardest day',
    objective: 'Explain what he chose when he could have had revenge.',
    play: [
      {
        title: 'Aisha asks',
        body: [
          'She asked him if any day had been harder than the battle of Uhud. He told her about a day he asked a leader for support and was turned away.',
          'He said he walked off grieving, and did not come to himself until he was a long way down the road.',
        ],
      },
      {
        title: 'An offer',
        body: ['He looked up and saw a cloud shading him. Then this happened.'],
        passage: riyad.mountains,
      },
      {
        kind: 'spot',
        id: 'mountains-spot',
        prompt: 'What did he ask for?',
        statements: [
          {
            text: 'That their descendants might worship God.',
            right: true,
            why: 'He looked past the people in front of him to the ones not yet born.',
          },
          {
            text: 'That the mountains should close over them.',
            right: false,
            why: 'That was the offer. He said no to it.',
          },
        ],
        takeaway: 'He hoped for the grandchildren of people who had hurt him.',
      },
      {
        kind: 'order',
        id: 'mountains-order',
        prompt: 'Put it in order.',
        items: [
          'He asks for support and is refused',
          'He walks away grieving',
          'He is offered revenge',
          'He hopes for good from them instead',
        ],
        takeaway: 'The mercy comes on the same day as the hurt.',
      },
      choose(
        'mountains-choose',
        'What makes this choice hard?',
        'He had the hurt, the power and the chance, all at once.',
        [
          [
            'He was still grieving when he was asked',
            'Yes. It was the hardest day he could remember.',
          ],
          ['He did not know what they had done', 'No. He told Aisha all of it.'],
          ['Nobody would have blamed him for waiting', 'He did not wait. He answered at once.'],
        ],
      ),
    ],
  },
  {
    id: 'prophet-asma',
    title: 'A belt cut in two',
    objective: 'Name four people who made the journey possible.',
    play: [
      {
        title: 'Packing in a hurry',
        body: ['Makkah was no longer safe. Aisha was in the house when the moment came to leave.'],
        passage: bukhari.asma,
      },
      {
        title: 'Three nights in a cave',
        body: [
          "He and Abu Bakr hid in a cave on Mount Thawr. Every night, Abu Bakr's son Abdullah brought news from the city and was back before dawn. Amir ibn Fuhayrah brought his flock past with milk.",
          'They had hired a guide who was still on the religion of Quraysh. They trusted him, and handed him their camels.',
        ],
      },
      {
        kind: 'match',
        id: 'asma-match',
        prompt: 'Who did what?',
        pairs: [
          { left: 'Asma', right: 'Tied up the food with her belt' },
          { left: 'Abdullah', right: 'Brought news at night' },
          { left: 'Amir ibn Fuhayrah', right: 'Brought milk with his flock' },
          { left: 'The hired guide', right: 'Knew the road' },
        ],
        takeaway: 'A journey that changed the world ran on ordinary jobs done well.',
      },
      {
        kind: 'spot',
        id: 'asma-spot',
        prompt: 'Which one is true of the guide?',
        statements: [
          {
            text: 'He was not a Muslim, and they trusted him.',
            right: true,
            why: 'Aisha says he followed the religion of Quraysh, and that they trusted him.',
          },
          {
            text: 'He was sent to spy on them.',
            right: false,
            why: 'He came to the cave with the camels, just as they had agreed.',
          },
        ],
        takeaway: 'They judged him by whether he could be trusted.',
      },
      choose(
        'asma-choose',
        'Why was Asma called "she of the two belts"?',
        'A name for life, from one quick act.',
        [
          ['She cut her belt to tie up the food', 'Yes. She cut it to tie the bag shut.'],
          ['She was given two belts as a gift', 'No. She had one, and cut it.'],
          ['She made belts for travellers', 'No. It comes from that one day.'],
        ],
      ),
    ],
  },
  {
    id: 'prophet-two',
    title: 'Two, in a cave',
    objective: "Explain how he answered his friend's fear.",
    play: [
      {
        title: 'Feet above them',
        body: [
          'They are hiding, and the people searching for them are right overhead. Abu Bakr speaks.',
        ],
        passage: bukhari.cave,
      },
      {
        kind: 'gap',
        id: 'two-gap',
        prompt: 'Finish the answer.',
        before: 'What do you think of two when God is',
        after: 'with them?',
        options: ['the third', 'far away', 'the judge'],
        answer: 'the third',
        takeaway: 'He counts again, and the number comes out differently.',
      },
      {
        title: 'He does not argue',
        body: [
          'Abu Bakr was right about the danger. One look down would have been enough.',
          'The answer does not say the danger is not there. It says they are not alone in it.',
        ],
      },
      {
        kind: 'sort',
        id: 'two-sort',
        prompt: 'Does the answer say this?',
        bins: ['It says this', 'It does not'],
        items: [
          { label: 'God is with us', bin: 0, why: 'That is the whole answer.' },
          { label: 'You should not feel afraid', bin: 1, why: 'He never blames him for it.' },
          { label: 'They cannot see us', bin: 1, why: 'He does not deny that they could.' },
        ],
        takeaway: 'He comforts him without telling him off.',
      },
      choose(
        'two-choose',
        'Someone you love is afraid of something real. What does this answer teach?',
        'Being with someone matters more than explaining the fear away.',
        [
          ['Remind them they are not alone', 'Yes. That is what he did.'],
          ['Tell them it is not really happening', 'He did not. The danger was real.'],
          ['Tell them to be braver', 'He did not. He turned a question back with hope in it.'],
        ],
      ),
    ],
  },
  {
    id: 'prophet-suraqa',
    title: 'The rider behind them',
    objective: 'Retell how a hunter became someone who helped.',
    play: [
      {
        title: 'A price on each of them',
        body: [
          'Quraysh offered a large reward for each man, dead or captured. Suraqa heard they had been seen by the coast. He told the man who saw them that it must be someone else, then rode out alone. He tells the rest himself.',
        ],
        passage: bukhari.suraqa,
      },
      {
        kind: 'order',
        id: 'suraqa-order',
        prompt: "Put Suraqa's day in order.",
        items: [
          'He hears about the reward',
          'He gets close enough to hear recitation',
          'His horse sinks into the ground',
          'He calls out that they are safe from him',
        ],
        takeaway: 'He set out to catch them and ended up asking for peace.',
      },
      {
        title: 'What he offered, and what they asked',
        body: [
          'He told them what people were planning and offered them food and supplies. They took nothing. They asked only that he keep quiet about them.',
          'He asked for a letter promising him safety, and one was written for him on a piece of leather.',
        ],
      },
      {
        kind: 'sort',
        id: 'suraqa-sort',
        prompt: 'Who does it belong to?',
        bins: ['Suraqa', 'The travellers'],
        items: [
          { label: 'Offered food and supplies', bin: 0, why: 'He offered. They did not take it.' },
          { label: 'Asked him to keep it quiet', bin: 1, why: 'It was the only thing they asked.' },
          { label: 'Asked for a letter of safety', bin: 0, why: 'He wanted it in writing.' },
          { label: 'Did not look back', bin: 1, why: 'Suraqa noticed this about the Prophet.' },
        ],
        takeaway: 'The hunted man promised safety to the hunter.',
      },
      choose(
        'suraqa-choose',
        'What did Suraqa notice as he got close?',
        'One of them kept reciting and never turned round.',
        [
          [
            'The Prophet was reciting and did not look back',
            'Yes. Abu Bakr was the one who kept looking.',
          ],
          ['They were riding as fast as they could', 'No. He says nothing about their speed.'],
          ['They had an army with them', 'No. It was a handful of people.'],
        ],
      ),
    ],
  },
  {
    id: 'prophet-mosque',
    title: 'A garden with no price',
    objective: 'Describe how the first mosque in the city was built.',
    play: [
      {
        title: 'Arriving in Madinah',
        body: [
          'He stayed fourteen nights in the upper part of the city, then moved on to the courtyard of Abu Ayyub. He prayed wherever he was when the time came, even in sheep pens. Then he asked for a mosque to be built.',
        ],
        passage: bukhari.build,
      },
      {
        kind: 'spot',
        id: 'mosque-spot',
        prompt: 'What happened with the land?',
        statements: [
          {
            text: 'He offered to pay, and they would not take money.',
            right: true,
            why: 'He asked them to name a price. They wanted it only from God.',
          },
          {
            text: 'He took it because he was their leader.',
            right: false,
            why: 'He asked for a price first.',
          },
        ],
        takeaway: 'He asked as a buyer, and they answered as givers.',
      },
      {
        title: 'Everyone carries stone',
        body: [
          'They used what was on the land. Palm trunks lined the side that faces the direction of prayer. Anas remembers what people chanted.',
        ],
        passage: bukhari.stones,
      },
      {
        kind: 'match',
        id: 'mosque-match',
        prompt: 'Match each part.',
        pairs: [
          { left: 'Palm trunks', right: 'The side you face to pray' },
          { left: 'Stones', right: 'The sides of the doorway' },
          { left: 'A chant', right: 'Kept everyone in time' },
        ],
        takeaway: 'You could have walked past and heard it going up.',
      },
      choose(
        'mosque-choose',
        'Where was the Prophet (peace be upon him) during the work?',
        'Anas says he was with them.',
        [
          ['There with them', 'Yes. "And the Messenger of God was with them."'],
          ['Waiting until it was ready', 'No. He was there while they carried the stone.'],
          ['Away on a journey', 'No. He had just arrived, and he stayed.'],
        ],
      ),
    ],
    reviewerNote:
      'The narration also says the land held old graves, which were moved. The lesson leaves this out; decide whether it should.',
  },
  {
    id: 'prophet-half',
    title: 'Half of everything',
    objective: 'Explain what each man offered the other.',
    play: [
      {
        title: 'A stranger and a host',
        body: [
          "People arriving from Makkah had left their homes behind. The Prophet (peace be upon him) paired each with someone in Madinah, as brothers. He paired Abd al-Rahman with Sa'd, who was well off. Sa'd spoke first.",
        ],
        passage: bukhari.half,
      },
      {
        kind: 'match',
        id: 'half-match',
        prompt: 'What did each one do?',
        pairs: [
          { left: "Sa'd", right: 'Offered half of what he owned' },
          { left: 'Abd al-Rahman', right: 'Prayed for him and asked for the market' },
          { left: 'The Prophet', right: 'Made the two of them brothers' },
        ],
        takeaway: 'One gave without being asked. One thanked him and went to work.',
      },
      {
        title: 'He came back with cheese',
        body: [
          'Abd al-Rahman traded that same day and came home with dried cheese and butter left over. Before long he could pay for his own wedding.',
        ],
      },
      {
        kind: 'sort',
        id: 'half-sort',
        prompt: 'Generous, or self-reliant?',
        bins: ['Generous', 'Self-reliant'],
        items: [
          { label: '"Take half of what I have"', bin: 0, why: "Sa'd offered it straight away." },
          { label: '"Show me the market"', bin: 1, why: 'Abd al-Rahman wanted to earn.' },
          { label: '"God bless your wealth"', bin: 0, why: 'You can be generous with words too.' },
          { label: 'Trading with what he had', bin: 1, why: 'He started the same day.' },
        ],
        takeaway: 'The story has room for both, and praises neither over the other.',
      },
      choose(
        'half-choose',
        'How did Abd al-Rahman turn down the offer?',
        'You can say no to a gift and honour the giver.',
        [
          ["With a prayer for Sa'd and his family", 'Yes. Then he asked the way to the market.'],
          ['By saying he did not need anyone', 'No. He asked them to show him the way.'],
          ['By taking it and giving it away', 'No. He never took it.'],
        ],
      ),
    ],
  },
  {
    id: 'prophet-farewell',
    title: 'Pass it on',
    objective: 'Explain what he called sacred, and what he asked the crowd to do.',
    play: [
      {
        title: 'Three questions',
        body: [
          'It is the Day of Sacrifice, during the Hajj. He asks the crowd which month it is, which place, which day. Each time they say, "God and His Messenger know best," and he stays silent until they wonder if he will give it a new name.',
        ],
        passage: riyad.farewell,
      },
      {
        kind: 'gap',
        id: 'farewell-gap',
        prompt: 'Finish the sentence.',
        before: 'Your lives, your property and your',
        after: 'are sacred.',
        options: ['honour', 'opinions', 'plans'],
        answer: 'honour',
        takeaway: "Harming someone's name stands beside harming their body or their things.",
      },
      {
        title: 'Why ask about the day?',
        body: [
          'Everyone there already knew that the day, the place and the month were sacred. Now he says a person is sacred in the same way.',
        ],
      },
      {
        title: 'Then he hands it over',
        body: ['He asks them to carry it to people who are not there.'],
        passage: riyad.passOn,
      },
      {
        kind: 'spot',
        id: 'farewell-spot',
        prompt: 'Who might understand it best?',
        statements: [
          {
            text: 'Perhaps someone who was not there.',
            right: true,
            why: 'He says a person it is passed on to may understand it better.',
          },
          {
            text: 'Only the people who heard him.',
            right: false,
            why: 'He says it may be the other way round.',
          },
        ],
        takeaway: 'That could be anyone it has reached, including you.',
      },
      choose(
        'farewell-choose',
        'Which of these breaks what he called sacred?',
        'Lives, property and honour. Words can break the third.',
        [
          ['Spreading something shameful about someone', 'Yes. That is their honour.'],
          ['Disagreeing with someone politely', 'No. Nothing of theirs is harmed.'],
          ['Asking someone to repay a loan', 'No. Asking for what is yours is not harm.'],
        ],
      ),
    ],
  },
  {
    id: 'prophet-home',
    title: 'Behind the front door',
    objective: 'Describe what he did at home.',
    play: [
      {
        title: 'Someone asks Aisha',
        body: [
          'What was he like where nobody was watching? Someone asked the person who would know.',
        ],
        passage: riyad.home,
      },
      {
        kind: 'gap',
        id: 'home-gap',
        prompt: 'Finish her answer.',
        before: 'He would be busy with his',
        after: '.',
        options: ["family's work", 'visitors', 'own rest'],
        answer: "family's work",
        takeaway: 'Her first answer is housework.',
      },
      {
        title: 'Then he left for prayer',
        body: [
          'She puts the two side by side. He helped at home, and when it was time, he went to pray. One did not replace the other.',
        ],
      },
      {
        kind: 'sort',
        id: 'home-sort',
        prompt: 'Does it fit her answer?',
        bins: ['Fits', 'Does not fit'],
        items: [
          { label: 'Clearing up without being asked', bin: 0, why: 'That is serving your family.' },
          { label: 'Waiting to be served', bin: 1, why: 'She describes the opposite.' },
          {
            label: 'Leaving for prayer on time',
            bin: 0,
            why: 'She says he went when it was time.',
          },
          {
            label: 'Being kind only when guests are there',
            bin: 1,
            why: 'She is describing home, not a visit.',
          },
        ],
        takeaway: 'Character is what your family could say about you.',
      },
      choose(
        'home-choose',
        'Why does it matter that Aisha answered this?',
        'She saw what nobody outside could see.',
        [
          ['She lived with him', 'Yes. She is describing ordinary days.'],
          ['She had heard about it from others', 'No. It was her own home.'],
          ['She was asked about his speeches', 'No. She was asked about his house.'],
        ],
      ),
    ],
  },
  {
    id: 'prophet-cloak',
    title: 'The pulled cloak',
    objective: 'Retell how he answered rough treatment.',
    play: [
      {
        title: 'A walk with Anas',
        body: ['Anas is walking beside him. He is wearing a cloak with a thick, rough edge.'],
        passage: riyad.cloak,
      },
      {
        kind: 'order',
        id: 'cloak-order',
        prompt: 'Put it in order.',
        items: [
          'A man pulls his cloak hard enough to leave a mark',
          'The man demands something',
          'He turns and laughs',
          'He has something given to him',
        ],
        takeaway: 'Count the steps. There is no scolding anywhere.',
      },
      {
        title: 'Two ways it was rude',
        body: [
          'The man hurt him, and then he gave an order instead of asking. Anas noticed the mark on his shoulder. The answer was a laugh and a gift.',
        ],
      },
      {
        kind: 'spot',
        id: 'cloak-spot',
        prompt: 'Which one did he do?',
        statements: [
          {
            text: 'Gave the man what he came for.',
            right: true,
            why: 'He ordered something to be given to him.',
          },
          {
            text: 'Told him to come back when he could be polite.',
            right: false,
            why: 'He sets no condition at all.',
          },
        ],
        takeaway: 'He answered the need and let the manner go.',
      },
      choose(
        'cloak-choose',
        'Someone is short with you because they need help. What is closest to this story?',
        'Look for the need under the rudeness.',
        [
          ['Help, and let the tone pass', 'Yes. That is what happened here.'],
          ['Answer them in the same tone', 'No. He laughed instead.'],
          ['Help, then remind them all week', 'No. The story ends with the gift.'],
        ],
      ),
    ],
    reviewerNote:
      'This is about letting go of rudeness to yourself. Check it cannot be read as telling someone to put up with abuse.',
  },
  {
    id: 'prophet-easier',
    title: 'The easier one',
    objective: 'Explain when he chose ease, and when he did not.',
    play: [
      {
        title: 'Given a choice',
        body: ['Aisha noticed a pattern in how he decided things.'],
        passage: riyad.easier,
      },
      {
        kind: 'gap',
        id: 'easier-gap',
        prompt: 'Add the condition.',
        before: 'He took the easier one, as long as it was not',
        after: '.',
        options: ['a sin', 'free', 'unpopular'],
        answer: 'a sin',
        takeaway: 'There was one limit, and he kept far away from it.',
      },
      {
        title: 'Harder is not holier',
        body: [
          'Both choices were allowed, and he took the lighter one. Choosing the hard way is not, by itself, a sign of being better.',
        ],
      },
      {
        kind: 'sort',
        id: 'easier-sort',
        prompt: 'What would this pattern say?',
        bins: ['Take the easier', 'Stay away'],
        items: [
          {
            label: 'Two good ways to travel, one shorter',
            bin: 0,
            why: 'Both are fine, so take the easier.',
          },
          { label: 'A quick way that needs a lie', bin: 1, why: 'Now the easy one is wrong.' },
          { label: 'A simple meal or a complicated one', bin: 0, why: 'Neither is wrong.' },
          {
            label: 'Saving time by breaking a promise',
            bin: 1,
            why: 'That is not just an easier way.',
          },
        ],
        takeaway: 'First ask if it is right. Then ask if it is easy.',
      },
      choose('easier-choose', 'What did he never do for himself?', 'Aisha uses the word "never".', [
        ['Take revenge', 'Yes. Not over anything, she says.'],
        ['Accept help', 'She does not say that.'],
        ['Make a choice', 'She says he did, and that he took the easier one.'],
      ]),
    ],
  },
];

const built = buildChapter(DRAFTS, {
  stageId: 'stage-live',
  sourceIds: ['src-bukhari'],
  schoolScope: 'Shared across the Sunni schools',
  check:
    'Check the Arabic against a printed edition, the draft English, and that the retelling adds nothing the narration does not say.',
});
export const prophetLessons = built.lessons;
export const prophetExercises = built.exercises;
export const prophetBeats = built.beats;
