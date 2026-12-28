// Every version of Clipment, newest first. A new release gets a new entry at the top, in both languages.
import type { Lang } from './text';

export type Kind = 'new' | 'better' | 'fixed' | 'gone';
export type Patch = { v: string; title: Record<Lang, string>; list: [Kind, string, string][] }; // kind, English, Arabic

export const patches: Patch[] = [
  {
    v: '0.14.0', title: { en: 'One folder, if you like', ar: 'كلها في ملف واحد، إذا تبغى' },
    list: [
      ['new', 'Choose how clips are sorted: a folder for each game, or all of them together in one.', 'اختر ترتيب مقاطعك: ملف لكل لعبة، أو كلها مع بعض في ملف واحد.'],
      ['new', 'Clipment is in the Microsoft Store.', 'Clipment صار في متجر مايكروسوفت.'],
    ],
  },
  {
    v: '0.13.0', title: { en: 'Your word', ar: 'كلمتك' },
    list: [
      ['new', 'Say a word of your own and the clip is saved. Any language works: say it three times and Clipment knows it.', 'قول كلمة من اختيارك وينحفظ المقطع. بأي لغة: تقولها ثلاث مرات ويحفظها.'],
      ['new', 'The clip ends just before your word, so nobody hears it.', 'المقطع يوقف قبل كلمتك، فما أحد يسمعها.'],
      ['new', 'It listens on your PC only, only while instant replay is on, and not at all until you teach it a word.', 'يسمعها على جهازك بس، ولما تكون الإعادة الفورية شغالة بس، وما يسمع أبدًا قبل ما تعلّمه كلمة.'],
    ],
  },
  {
    v: '0.12.1', title: { en: 'A clean start', ar: 'بداية نظيفة' },
    list: [
      ['fixed', 'No more black picture at the start of a clip, or after you switch displays.', 'راحت الصورة السوداء في بداية المقطع، وبعد ما تبدّل الشاشة.'],
    ],
  },
  {
    v: '0.12.0', title: { en: 'No border around your screen', ar: 'بدون إطار حول شاشتك' },
    list: [
      ['gone', 'The yellow border that Windows draws around a captured screen, on every version of Windows.', 'الإطار الأصفر اللي يرسمه ويندوز حول الشاشة وقت التصوير، في كل إصدارات ويندوز.'],
      ['new', 'Your browser has a slider and a track of its own.', 'المتصفح صار له شريط صوت ومسار لحاله.'],
      ['new', 'A privacy policy, in plain words.', 'سياسة خصوصية بكلام واضح.'],
    ],
  },
  {
    v: '0.11.1', title: { en: 'The length in one press', ar: 'المدة بضغطة وحدة' },
    list: [
      ['better', 'Choose the length of a clip with one press, from 15 seconds to 5 minutes. The tape zooms to match.', 'اختر مدة المقطع بضغطة وحدة، من 15 ثانية إلى 5 دقائق، والشريط يتغيّر معها.'],
      ['gone', 'Dragging a slash to set the length. It got in the way more than it helped.', 'سحب الشرطة عشان تحدد المدة. كان يضايق أكثر مما يفيد.'],
    ],
  },
  {
    v: '0.11.0', title: { en: 'Real keys', ar: 'أزرار زي الكيبورد' },
    list: [
      ['new', 'Save clip and Record are keys that go down when you press them.', 'احفظ المقطع وسجّل صاروا أزرار تنزل لما تضغطها.'],
      ['new', 'The live preview runs at the frame rate you record with, and has its own switch.', 'المعاينة المباشرة تشتغل بنفس معدل الإطارات اللي تسجّل فيه، ولها مفتاح لحالها.'],
      ['better', 'Always dark, and every volume ends at 100%.', 'داكن دايمًا، وكل مستويات الصوت تنتهي عند 100%.'],
    ],
  },
  {
    v: '0.10.0', title: { en: 'A completely new look', ar: 'شكل جديد بالكامل' },
    list: [
      ['new', 'Everything on one screen, built around the tape: the last moments pass by, and two slashes mark what a press saves.', 'كل شي في شاشة وحدة حول الشريط: آخر لحظاتك تمشي قدامك، وشرطتين تحدد اللي ينحفظ.'],
      ['new', 'Every sound has its own line on the tape.', 'كل صوت له سطره الخاص على الشريط.'],
    ],
  },
  {
    v: '0.9.0', title: { en: 'It finds your sounds', ar: 'يلقى الأصوات لحاله' },
    list: [
      ['new', 'Your game, voice chat and music are found by themselves, each on its own track.', 'يلقى صوت اللعبة والمحادثة والموسيقى لحاله، وكل واحد في مساره.'],
      ['new', 'The Audio page shows what is playing but not in your clips, and adds it with one click.', 'صفحة الصوت توريك وش شغال وما يدخل في مقاطعك، وتضيفه بضغطة.'],
      ['gone', 'The one track that mixed every sound of the PC together.', 'المسار الواحد اللي كان يخلط كل أصوات الجهاز مع بعض.'],
    ],
  },
  {
    v: '0.8.0', title: { en: 'It keeps itself up to date', ar: 'يحدّث نفسه' },
    list: [
      ['new', 'Clipment looks for a new version once a day and installs it the next time it starts.', 'Clipment يشوف مرة في اليوم إذا فيه إصدار جديد، ويثبّته أول ما يشتغل بعدها.'],
    ],
  },
  {
    v: '0.7.0', title: { en: 'Change the mix afterwards', ar: 'عدّل الأصوات بعدين' },
    list: [
      ['new', 'Mute any sound of a saved clip, keep only one, or change how loud each of them is.', 'اكتم أي صوت في مقطع محفوظ، أو خلّ صوت واحد بس، أو غيّر مستوى كل واحد.'],
      ['fixed', 'Copies of a clip contain all of its sounds.', 'النسخ صارت فيها كل أصوات المقطع.'],
    ],
  },
  {
    v: '0.6.0', title: { en: 'Arabic', ar: 'بالعربي' },
    list: [
      ['new', 'The whole program in Arabic, from right to left. One press changes the language.', 'البرنامج كله بالعربي، من اليمين لليسار. وتبدّل اللغة بضغطة وحدة.'],
      ['new', 'An installer.', 'برنامج تثبيت.'],
    ],
  },
  {
    v: '0.5.0', title: { en: 'For control decks', ar: 'لأجهزة التحكم' },
    list: [
      ['new', 'Buttons on a control deck can save a clip, start a recording, and turn instant replay on and off.', 'أزرار جهاز التحكم تقدر تحفظ مقطع، وتبدأ تسجيل، وتشغّل الإعادة الفورية وتوقفها.'],
    ],
  },
  {
    v: '0.4.3', title: { en: 'Ready when Windows is', ar: 'جاهز مع ويندوز' },
    list: [
      ['new', 'Start with Windows, keep running in the background, and open straight to the tray.', 'يشتغل مع ويندوز، ويكمّل في الخلفية، ويفتح في شريط المهام على طول.'],
    ],
  },
  {
    v: '0.4.2', title: { en: 'A clip is always saved', ar: 'المقطع ينحفظ دايمًا' },
    list: [
      ['better', 'Without a folder of your own, clips go to Videos\\Clipment.', 'إذا ما اخترت مكان، تنحفظ المقاطع في Videos\\Clipment.'],
      ['fixed', 'If Windows does not allow a folder, the clip goes to a second place and Clipment tells you where.', 'إذا منع ويندوز الحفظ في مجلد، ينحفظ المقطع في مكان ثاني ويقول لك وينه.'],
    ],
  },
  {
    v: '0.4.1', title: { en: 'The right folder', ar: 'المجلد الصحيح' },
    list: [
      ['fixed', 'Changing the folder opens the one you have now, not Documents.', 'لما تغيّر المجلد يفتح لك مجلدك الحالي، مو المستندات.'],
    ],
  },
  {
    v: '0.4.0', title: { en: 'Two slashes', ar: 'شرطتين' },
    list: [
      ['new', 'A logo, icons and letters of its own.', 'شعار وأيقونات وخطوط خاصة فيه.'],
      ['new', 'A short message on the screen when a clip is saved.', 'رسالة قصيرة على الشاشة لما ينحفظ المقطع.'],
      ['better', 'Making a clip smaller is faster, and does not make a copy when none is needed.', 'تصغير المقطع أسرع، وما يسوي نسخة إذا ما يحتاج.'],
    ],
  },
  {
    v: '0.3.0', title: { en: 'It is called Clipment', ar: 'صار اسمه Clipment' },
    list: [
      ['new', 'Trim a clip inside the program, at once and without losing quality.', 'قص المقطع داخل البرنامج، على طول وبدون ما تنقص الجودة.'],
      ['new', 'Make a clip fit into 10, 50, 100 or 500 MB and paste it into a chat.', 'صغّر المقطع إلى 10 أو 50 أو 100 أو 500 ميجا، والصقه في المحادثة.'],
    ],
  },
  {
    v: '0.2.0', title: { en: 'Every sound under control', ar: 'كل صوت تحت يدك' },
    list: [
      ['new', 'A volume slider for every sound, which also shows how loud it is right now.', 'شريط مستوى لكل صوت، ويوريك كم مستواه الحين.'],
      ['new', 'If Windows has muted your microphone, Clipment says so and can unmute it.', 'إذا كان الميكروفون مكتوم في ويندوز، يقول لك ويقدر يشغّله.'],
      ['fixed', 'Clips no longer end up silent, and several loud sounds at once no longer distort.', 'ما عاد يطلع مقطع بدون صوت، وما عاد يتشوّه الصوت إذا علت كم صوت مع بعض.'],
    ],
  },
  {
    v: '0.1.0', title: { en: 'The first version', ar: 'أول إصدار' },
    list: [
      ['new', 'Instant replay: the last moments stay in memory, and one shortcut saves them.', 'الإعادة الفورية: آخر لحظاتك تبقى في الذاكرة، واختصار واحد يحفظها.'],
      ['new', 'Full recordings, a folder for each game, and separate tracks for your sounds.', 'تسجيل كامل، وملف لكل لعبة، ومسارات منفصلة للأصوات.'],
      ['new', 'Video in H.264, HEVC or AV1, made by the graphics card.', 'فيديو H.264 أو HEVC أو AV1، والشغل على كرت الشاشة.'],
    ],
  },
];
export const at = (v: string) => `v${v.replaceAll('.', '-')}`;
