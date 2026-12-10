/**
 * Character-Specific Interactive Japanese Teasing Dialogue & Voice Persona Engine (Mixel Phase A2)
 *
 * Defaults Mixel-Chan 2.0 (cute playful teasing kouhai/idol) and Serena Lite (velvet teasing gothic onee-san)
 * to expressive Japanese dialogue with 5-locale subtitles and anti-repeat random picking across
 * 6 tactile teasing zones: head_pat, cheek_pinch, cheek_jito, cheek_puffed, body_tease, intro_greeting.
 */

export type TeaseZone =
  | 'head_pat'
  | 'cheek_pinch'
  | 'cheek_jito'
  | 'cheek_puffed'
  | 'body_tease'
  | 'intro_greeting';

export type HostedAnimeVoiceId =
  | 'mixel_cute_ja'
  | 'serena_tease_ja'
  | 'tsundere_ja'
  | 'cozy_whisper_ja';

export interface CharacterVoiceProfile {
  modelKey: 'hizuki-saya' | 'kuroha-rin' | 'mixel-chan' | 'serena-lite' | 'default';
  defaultLang: 'ja-JP';
  hostedVoiceId: HostedAnimeVoiceId;
  browserPitch: number;
  browserRate: number;
  personaNameEn: string;
  personaNameZh: string;
  personaNameJa: string;
}

export interface TeaseLine {
  id: string;
  /** Japanese script with inline [expression]/[motion] director cues */
  jaScript: string;
  /** Localized subtitles shown softly beneath the Japanese line */
  subtitles: {
    en: string;
    'zh-CN': string;
    'zh-TW': string;
    ja: string;
    ko: string;
  };
}

export const CHARACTER_VOICE_PROFILES: Record<'hizuki-saya' | 'kuroha-rin' | 'mixel-chan' | 'serena-lite' | 'default', CharacterVoiceProfile> = {
  'hizuki-saya': {
    modelKey: 'hizuki-saya',
    defaultLang: 'ja-JP',
    hostedVoiceId: 'serena_tease_ja',
    browserPitch: 1.08,
    browserRate: 0.99,
    personaNameEn: 'Hizuki Saya · Glamour Tease (JA)',
    personaNameZh: '绯月纱夜 · 御姐甜撩日语',
    personaNameJa: '緋月紗夜 · 小悪魔クールボイス',
  },
  'kuroha-rin': {
    modelKey: 'kuroha-rin',
    defaultLang: 'ja-JP',
    hostedVoiceId: 'mixel_cute_ja',
    browserPitch: 1.14,
    browserRate: 1.01,
    personaNameEn: 'Kuroha Rin · Sweet Alluring (JA)',
    personaNameZh: '黑羽凛音 · 甜酷纯欲日语',
    personaNameJa: '黒羽凛音 · 小悪魔甘えボイス',
  },
  'mixel-chan': {
    modelKey: 'mixel-chan',
    defaultLang: 'ja-JP',
    hostedVoiceId: 'mixel_cute_ja',
    browserPitch: 1.26,
    browserRate: 1.06,
    personaNameEn: 'Mixel-Chan · Cute Teasing (JA)',
    personaNameZh: 'Mixel-Chan · 元气挑逗日语',
    personaNameJa: 'Mixel-Chan · 甘え挑発ボイス',
  },
  'serena-lite': {
    modelKey: 'serena-lite',
    defaultLang: 'ja-JP',
    hostedVoiceId: 'serena_tease_ja',
    browserPitch: 1.02,
    browserRate: 0.96,
    personaNameEn: 'Serena Lite · Velvet Tease (JA)',
    personaNameZh: 'Serena · 魅惑御姐挑逗日语',
    personaNameJa: 'Serena · お姉さん挑発ボイス',
  },
  default: {
    modelKey: 'default',
    defaultLang: 'ja-JP',
    hostedVoiceId: 'mixel_cute_ja',
    browserPitch: 1.18,
    browserRate: 1.04,
    personaNameEn: 'Cute Anime VTuber (JA)',
    personaNameZh: '元气二次元日语声线',
    personaNameJa: 'アニメ VTuber ボイス',
  },
};

export function resolveVoiceProfileForModel(modelId: string): CharacterVoiceProfile {
  const key = (modelId || '').toLowerCase();
  if (key.includes('hizuki') || key.includes('saya')) return CHARACTER_VOICE_PROFILES['hizuki-saya'];
  if (key.includes('kuroha')) return CHARACTER_VOICE_PROFILES['kuroha-rin'];
  if (key.includes('serena')) return CHARACTER_VOICE_PROFILES['serena-lite'];
  if (key.includes('mixel')) return CHARACTER_VOICE_PROFILES['mixel-chan'];
  return CHARACTER_VOICE_PROFILES.default;
}

const MIXEL_CHAN_LINES: Record<TeaseZone, TeaseLine[]> = {
  intro_greeting: [
    {
      id: 'mc_intro_1',
      jaScript: '[happy][bow] やっほー！Mixel-Chan だよっ♪ ほっぺをぷにぷにしたり、いっぱい構ってね？約束だよ〜！',
      subtitles: {
        en: "Yahoo! I'm Mixel-Chan♪ Squish my cheeks and tease me lots, okay? Promise~!",
        'zh-CN': '呀吼！我是 Mixel-Chan 哦♪ 可以捏捏我的脸颊，多多来逗我玩吧？说好咯~！',
        'zh-TW': '呀吼！我是 Mixel-Chan 喔♪ 可以捏捏我的臉頰，多多來逗我玩吧？說好囉~！',
        ja: 'やっほー！Mixel-Chan だよっ♪ ほっぺをぷにぷにしたり、いっぱい構ってね？約束だよ〜！',
        ko: '야호! Mixel-Chan이야♪ 볼도 꼬집어 보고 많이 놀아줘! 약속이야~!',
      },
    },
    {
      id: 'mc_intro_2',
      jaScript: '[wink][tilt] ふふっ、やっと会いに来てくれたね？退屈させたらお仕置きしちゃうんだからっ♪',
      subtitles: {
        en: 'Hehe, you finally came to see me? Bore me and I might have to punish you♪',
        'zh-CN': '呼呼，终于来看我啦？要是让我觉得无聊，可是要惩罚你的哦♪',
        'zh-TW': '呼呼，終於來看我啦？要是讓我覺得無聊，可是要懲罰你的喔♪',
        ja: 'ふふっ、やっと会いに来てくれたね？退屈させたらお仕置きしちゃうんだからっ♪',
        ko: '후후, 드디어 보러 와줬네? 심심하게 만들면 벌 줄 거야♪',
      },
    },
  ],
  head_pat: [
    {
      id: 'mc_pat_1',
      jaScript: '[happy][tilt] ふふっ、そんなに優しくなでられたら…本当に甘えちゃうよ？いいの？',
      subtitles: {
        en: "Hehe, pat me that gently and I'll really get spoiled... are you sure?",
        'zh-CN': '呼呼，这么温柔地摸我头的话…我可是真的会撒娇哦？可以吗？',
        'zh-TW': '呼呼，這麼溫柔地摸我頭的話…我可是真的會撒嬌喔？可以嗎？',
        ja: 'ふふっ、そんなに優しくなでられたら…本当に甘えちゃうよ？いいの？',
        ko: '후후, 그렇게 부드럽게 쓰다듬으면… 진짜 응석 부릴 거야? 괜찮아?',
      },
    },
    {
      id: 'mc_pat_2',
      jaScript: '[giggle][nod] えへへ〜、髪が乱れちゃうでしょ？…でも、もう少しだけ続けていいよ♪',
      subtitles: {
        en: "Ehehe~ you'll mess up my hair! ...Okay, maybe keep going just a little longer♪",
        'zh-CN': '诶嘿嘿~ 头发会被你揉乱的啦？…不过，再多摸一小会儿也可以哦♪',
        'zh-TW': '欸嘿嘿~ 頭髮會被你揉亂的啦？…不過，再多摸一小會兒也可以喔♪',
        ja: 'えへへ〜、髪が乱れちゃうでしょ？…でも、もう少しだけ続けていいよ♪',
        ko: '에헤헤~ 머리 헝클어지잖아? …그래도 조금만 더 해줘도 돼♪',
      },
    },
    {
      id: 'mc_pat_3',
      jaScript: '[blush] んぅ…頭なでるの、ちょっとずるいよぉ…顔が熱くなっちゃうじゃん。',
      subtitles: {
        en: 'Mmh... head pats are totally unfair... my face is getting warm.',
        'zh-CN': '唔…突然摸头杀也太狡猾了吧…脸都发烫了啦。',
        'zh-TW': '唔…突然摸頭殺也太狡猾了吧…臉都發燙了啦。',
        ja: 'んぅ…頭なでるの、ちょっとずるいよぉ…顔が熱くなっちゃうじゃん。',
        ko: '으응… 머리 쓰다듬기는 반칙이야… 얼굴 뜨거워지잖아.',
      },
    },
    {
      id: 'mc_pat_4',
      jaScript: '[wink] ねぇねぇ、ご褒美のなでなで？じゃあ次は、私がきみの頭をなでる番ね〜♪',
      subtitles: {
        en: "Hey, reward head-pats? Then next, it's my turn to pat your head~♪",
        'zh-CN': '呐呐，这是奖励摸摸头吗？那下次轮到我来摸你的头咯~♪',
        'zh-TW': '吶吶，這是獎勵摸摸頭嗎？那下次換我來摸你的頭囉~♪',
        ja: 'ねぇねぇ、ご褒美のなでなで？じゃあ次は、私がきみの頭をなでる番ね〜♪',
        ko: '있지, 칭찬 쓰다듬기야? 그럼 다음엔 내가 네 머리 쓰다듬어 줄 차례야~♪',
      },
    },
  ],
  cheek_pinch: [
    {
      id: 'mc_cheek_1',
      jaScript: '[blush][tilt] わわっ！ほっぺ伸びちゃうってば〜！もちもちじゃないよっ！',
      subtitles: {
        en: "Wawah! My cheek is stretching~! It's not mochi, hey!",
        'zh-CN': '哇哇！脸颊要被你拉长啦~！才不是软绵绵的糯米团子呢！',
        'zh-TW': '哇哇！臉頰要被你拉長啦~！才不是軟綿綿的麻糬呢！',
        ja: 'わわっ！ほっぺ伸びちゃうってば〜！もちもちじゃないよっ！',
        ko: '와앗! 볼 늘어나잖아~! 찹쌀떡 아니거든!',
      },
    },
    {
      id: 'mc_cheek_2',
      jaScript: '[wink] ふふっ、私のほっぺ、そんなに気に入っちゃった？触り放題じゃないんだからね〜',
      subtitles: {
        en: "Hehe, fell in love with my cheeks? It's not all-you-can-squish, you know~",
        'zh-CN': '呼呼，这么喜欢捏我的脸呀？这里可不是免费随便捏的哦~',
        'zh-TW': '呼呼，這麼喜歡捏我的臉呀？這裡可不是免費隨便捏的喔~',
        ja: 'ふふっ、私のほっぺ、そんなに気に入っちゃった？触り放題じゃないんだからね〜',
        ko: '후후, 내 볼이 그렇게 마음에 들었어? 무제한 꼬집기는 안 되거든~',
      },
    },
    {
      id: 'mc_cheek_3',
      jaScript: '[surprised] きゃっ！急にぷにぷにするなんて、ほんとイタズラっ子だなぁ〜',
      subtitles: {
        en: 'Kya! Squishing me out of nowhere — what a little troublemaker~',
        'zh-CN': '呀！突然伸手捏过来，你真是个爱恶作剧的家伙呀~',
        'zh-TW': '呀！突然伸手捏過來，你真是個愛惡作劇的傢伙呀~',
        ja: 'きゃっ！急にぷにぷにするなんて、ほんとイタズラっ子だなぁ〜',
        ko: '꺄악! 갑자기 말랑말랑 꼬집다니, 진짜 장난꾸러기네~',
      },
    },
  ],
  cheek_jito: [
    {
      id: 'mc_jito_1',
      jaScript: '[tsun] じーっ……ねぇ、いつまで引っ張ってるつもり？手、離しなさいよぉ…',
      subtitles: {
        en: 'Stare... Hey, how long are you gonna keep pulling? Let go already...',
        'zh-CN': '盯——…喂，你打算拉着不放到什么时候呀？快松手啦…',
        'zh-TW': '盯——…喂，你打算拉著不放到什麼時候呀？快鬆手啦…',
        ja: 'じーっ……ねぇ、いつまで引っ張ってるつもり？手、離しなさいよぉ…',
        ko: '지이이…… 있지, 언제까지 당기고 있을 거야? 손 놔아…',
      },
    },
    {
      id: 'mc_jito_2',
      jaScript: '[pout] もうっ…完全に遊んでるでしょ？あとで倍返しするからねっ！',
      subtitles: {
        en: "Geez... you're totally messing with me, right? I'm getting you back double!",
        'zh-CN': '真是的…你完全是在捉弄我吧？待会儿我可要加倍奉还哦！',
        'zh-TW': '真是的…你完全是在捉弄我吧？待會兒我可要加倍奉還喔！',
        ja: 'もうっ…完全に遊んでるでしょ？あとで倍返しするからねっ！',
        ko: '정말… 완전히 가지고 노는 거지? 나중에 두 배로 갚아줄 거야!',
      },
    },
  ],
  cheek_puffed: [
    {
      id: 'mc_puff_1',
      jaScript: '[pout][shake] ぷくーっ！もう知らないっ！そんなにツンツンばっかりして、意地悪〜！',
      subtitles: {
        en: "Pffft! That's it! Poking me nonstop — you big meanie!",
        'zh-CN': '噗——！不理你了！一直戳戳戳个不停，大坏蛋~！',
        'zh-TW': '噗——！不理你了！一直戳戳戳個不停，大壞蛋~！',
        ja: 'ぷくーっ！もう知らないっ！そんなにツンツンばっかりして、意地悪〜！',
        ko: '뿌우! 이제 몰라! 그렇게 계속 콕콕 찌르기만 하고, 심술쟁이~!',
      },
    },
    {
      id: 'mc_puff_2',
      jaScript: '[fierce][hop] こらぁっ！何回つついたと思ってるの！今日のおやつ没収だからねっ！',
      subtitles: {
        en: 'Hey!! How many times did you poke me?! Snack privileges officially revoked!',
        'zh-CN': '喂！你数数自己戳了我几下了！今天的零食全部没收！',
        'zh-TW': '喂！你數數自己戳了我幾下了！今天的零食全部沒收！',
        ja: 'こらぁっ！何回つついたと思ってるの！今日のおやつ没収だからねっ！',
        ko: '이놈! 몇 번이나 찌른 줄 알아! 오늘 간식 압수야!',
      },
    },
  ],
  body_tease: [
    {
      id: 'mc_body_1',
      jaScript: '[surprised][hop] ひゃっ！？ちょ、ちょっと今どこクリックしたの〜？変態さんかなっ？',
      subtitles: {
        en: 'Hya!? W-wait, where did you just click~? Are you being naughty?',
        'zh-CN': '呀！？等、等等，你刚才鼠标点哪里了呀~？大色狼吗！',
        'zh-TW': '呀！？等、等等，你剛才滑鼠點哪裡了呀~？大色狼嗎！',
        ja: 'ひゃっ！？ちょ、ちょっと今どこクリックしたの〜？変態さんかなっ？',
        ko: '히익!? 자, 잠깐 지금 어디 클릭한 거야~? 변태야?!',
      },
    },
    {
      id: 'mc_body_2',
      jaScript: '[wink][blush] こらこらっ、変なとこ触らないの！…そんなに構ってほしいの？ふふっ♪',
      subtitles: {
        en: 'Hey hey, hands off! ...Or do you just want my attention that badly? Hehe♪',
        'zh-CN': '喂喂，不许乱戳奇怪的地方！…还是说，你就这么想让我陪你玩呀？呼呼♪',
        'zh-TW': '喂喂，不許亂戳奇怪的地方！…還是說，你就這麼想讓我陪你玩呀？呼呼♪',
        ja: 'こらこらっ、変なとこ触らないの！…そんなに構ってほしいの？ふふっ♪',
        ko: '이봐요, 이상한 데 만지지 마! …그렇게 나랑 놀고 싶은 거야? 후후♪',
      },
    },
    {
      id: 'mc_body_3',
      jaScript: '[giggle][tilt] くすぐったいってば〜！イタズラばかりすると、画面から飛び出しちゃうよ？',
      subtitles: {
        en: "That tickles~! Keep teasing me and I'll jump right out of your screen!",
        'zh-CN': '好痒好痒啦~！再这样老是捉弄我的话，我可要从屏幕里跳出来咯？',
        'zh-TW': '好癢好癢啦~！再這樣老是捉弄我的話，我可要從螢幕裡跳出來囉？',
        ja: 'くすぐったいってば〜！イタズラばかりすると、画面から飛び出しちゃうよ？',
        ko: '간지럽다니까~! 자꾸 장난치면 화면 밖으로 튀어나간다?',
      },
    },
    {
      id: 'mc_body_4',
      jaScript: '[tsun] むーっ、画面越しだからって調子に乗ってるでしょ〜？全部見えてるんだからねっ！',
      subtitles: {
        en: "Muu, getting bold just because there's a screen between us? I see everything!",
        'zh-CN': '唔——仗着隔着屏幕就得意忘形了对吧~？我可全都看在眼里呢！',
        'zh-TW': '唔——仗著隔著螢幕就得意忘形了對吧~？我可全都看在眼裡呢！',
        ja: 'むーっ、画面越しだからって調子に乗ってるでしょ〜？全部見えてるんだからねっ！',
        ko: '으음, 화면 너머라고 우쭐대는 거지~? 나 다 보고 있거든!',
      },
    },
    {
      id: 'mc_body_5',
      jaScript: '[starstruck][wink] えへっ、リボン可愛いでしょ？…って、見るだけにしてね？触るのは特別なんだから♪',
      subtitles: {
        en: 'Ehe, cute ribbon right? ...Look with your eyes only! Touching is VIP-only♪',
        'zh-CN': '诶嘿，蝴蝶结很可爱吧？…喂，只准看哦！碰一下可是 VIP 特权呢♪',
        'zh-TW': '欸嘿，蝴蝶結很可愛吧？…喂，只准看喔！碰一下可是 VIP 特權呢♪',
        ja: 'えへっ、リボン可愛いでしょ？…って、見るだけにしてね？触るのは特別なんだから♪',
        ko: '에헤, 리본 귀엽지? …눈으로만 봐! 만지는 건 특별 허가 필요하거든♪',
      },
    },
  ],
};

const SERENA_LINES: Record<TeaseZone, TeaseLine[]> = {
  intro_greeting: [
    {
      id: 'sr_intro_1',
      jaScript: '[smug][wink] ようこそ、私の聖堂へ。せっかく来たのだから、退屈させないでちょうだいね…ふふっ♪',
      subtitles: {
        en: 'Welcome to my sanctuary. Since you came all this way, try not to bore me... fufu♪',
        'zh-CN': '欢迎来到我的圣堂。既然大老远来了，可别让我感到无聊哦…呼呼♪',
        'zh-TW': '歡迎來到我的聖堂。既然大老遠來了，可別讓我感到無聊喔…呼呼♪',
        ja: 'ようこそ、私の聖堂へ。せっかく来たのだから、退屈させないでちょうだいね…ふふっ♪',
        ko: '내 성당에 어서 와. 모처럼 왔으니 심심하게 만들지 말아줘… 후후♪',
      },
    },
  ],
  head_pat: [
    {
      id: 'sr_pat_1',
      jaScript: '[smug][tilt] ふふ、私（わたくし）の頭に触れるなんて…なかなか大胆ね？嫌いじゃないわ。',
      subtitles: {
        en: "Fufu, daring to touch my head... quite bold of you. I don't dislike it.",
        'zh-CN': '呼呼，竟敢伸手碰我的头…胆子不小嘛？倒也不讨厌就是了。',
        'zh-TW': '呼呼，竟敢伸手碰我的頭…膽子不小嘛？倒也不討厭就是了。',
        ja: 'ふふ、私（わたくし）の頭に触れるなんて…なかなか大胆ね？嫌いじゃないわ。',
        ko: '후후, 내 머리에 손을 대다니… 꽤 대담하네? 싫진 않아.',
      },
    },
    {
      id: 'sr_pat_2',
      jaScript: '[blush] …もう、子供扱いしないでちょうだい。…別に、やめろとは言っていないけれど♪',
      subtitles: {
        en: "...Honestly, don't treat me like a child. ...Not that I told you to stop♪",
        'zh-CN': '…真是的，别把我当小孩子哄啊。…不过，我也没让你停下来哦♪',
        'zh-TW': '…真是的，別把我當小孩子哄啊。…不過，我也沒讓你停下來喔♪',
        ja: '…もう、子供扱いしないでちょうだい。…別に、やめろとは言っていないけれど♪',
        ko: '…정말, 애 취급하지 마. …딱히 멈추라고 한 건 아니지만♪',
      },
    },
  ],
  cheek_pinch: [
    {
      id: 'sr_cheek_1',
      jaScript: '[blush][tilt] あら…私の頬をつまむなんて、ずいぶん余裕ね？お返しされたいのかしら♪',
      subtitles: {
        en: 'Oh my... pinching my cheek so casually? Hoping I return the favor?♪',
        'zh-CN': '哎呀…捏我的脸捏得这么自然，是期待我加倍回礼吗♪',
        'zh-TW': '哎呀…捏我的臉捏得這麼自然，是期待我加倍回禮嗎♪',
        ja: 'あら…私の頬をつまむなんて、ずいぶん余裕ね？お返しされたいのかしら♪',
        ko: '어머… 내 볼을 그렇게 당당히 꼬집다니, 보답을 바라는 걸까♪',
      },
    },
  ],
  cheek_jito: [
    {
      id: 'sr_jito_1',
      jaScript: '[smug] ふーん…私の頬で遊ぶとは、いい度胸ね？覚悟はできているのかしら？',
      subtitles: {
        en: 'Hmm... playing with my cheek takes nerve. Ready for the consequences?',
        'zh-CN': '嗯哼…拿我的脸颊当玩具，勇气可嘉呢？做好觉悟了吗？',
        'zh-TW': '嗯哼…拿我的臉頰當玩具，勇氣可嘉呢？做好覺悟了嗎？',
        ja: 'ふーん…私の頬で遊ぶとは、いい度胸ね？覚悟はできているのかしら？',
        ko: '흐응… 내 볼로 장난치다니 배짱이 좋네? 각오는 되어 있겠지?',
      },
    },
  ],
  cheek_puffed: [
    {
      id: 'sr_puff_1',
      jaScript: '[pout][shake] もうっ…しつこいわよ？私の我慢にも限界があるんだからっ！',
      subtitles: {
        en: 'Honestly... how persistent! Even my patience has limits!',
        'zh-CN': '真是的…有完没完呀？我的耐心也是有限度的哦！',
        'zh-TW': '真是的…有完沒完呀？我的耐心也是有限度的喔！',
        ja: 'もうっ…しつこいわよ？私の我慢にも限界があるんだからっ！',
        ko: '정말… 끈질기네? 내 인내심에도 한계가 있다고!',
      },
    },
  ],
  body_tease: [
    {
      id: 'sr_body_1',
      jaScript: '[smug][tilt] あらあら…そんなところを突くなんて、なかなか悪い子ね？お仕置きが必要かしら♪',
      subtitles: {
        en: 'My, my... poking right there? What a naughty little thing. Need a punishment?♪',
        'zh-CN': '哎呀哎呀…竟然戳那种地方，真是个坏孩子呢？看来需要一点小惩罚了♪',
        'zh-TW': '哎呀哎呀…竟然戳那種地方，真是個壞孩子呢？看來需要一點小懲罰了♪',
        ja: 'あらあら…そんなところを突くなんて、なかなか悪い子ね？お仕置きが必要かしら♪',
        ko: '어머어머… 그런 곳을 찌르다니 꽤 나쁜 아이네? 벌이 필요할까♪',
      },
    },
    {
      id: 'sr_body_2',
      jaScript: '[wink] ふふっ、そんなに私のドレスが気になるの？…もっと近くで見せてあげましょうか？',
      subtitles: {
        en: 'Fufu, so fascinated by my dress? ...Shall I let you look a little closer?',
        'zh-CN': '呼呼，这么在意我的礼服吗？…要不要凑近一点看个够呢？',
        'zh-TW': '呼呼，這麼在意我的禮服嗎？…要不要湊近一點看個夠呢？',
        ja: 'ふふっ、そんなに私のドレスが気になるの？…もっと近くで見せてあげましょうか？',
        ko: '후후, 내 드레스가 그렇게 신경 쓰여? …더 가까이서 보여줄까?',
      },
    },
    {
      id: 'sr_body_3',
      jaScript: '[blush][hop] きゃっ…！不意打ちはずるいわよ…今のは心臓に悪いじゃない。',
      subtitles: {
        en: "Kya...! A surprise poke is unfair... that's bad for my heart.",
        'zh-CN': '呀…！搞偷袭太狡猾了吧…刚才那下吓我一跳呢。',
        'zh-TW': '呀…！搞偷襲太狡猾了吧…剛才那下嚇我一跳呢。',
        ja: 'きゃっ…！不意打ちはずるいわよ…今のは心臓に悪いじゃない。',
        ko: '꺄악…! 기습은 반칙이야… 방금 건 심장에 안 좋잖아.',
      },
    },
  ],
};

const KUROHA_RIN_LINES: Record<TeaseZone, TeaseLine[]> = {
  intro_greeting: [
    {
      id: 'kr_intro_1',
      jaScript: '[happy][tilt] こんばんはっ♪ 黒羽凛音だよ〜！ねぇねぇ、今夜は私とずっと一緒におしゃべりしてくれる？',
      subtitles: {
        en: "Good evening♪ I'm Kuroha Rin~! Hey, will you stay and keep me company all night?",
        'zh-CN': '晚上好呀♪ 我是黑羽凛音哦~！呐呐，今晚要一直留下来陪我聊天吗？',
        'zh-TW': '晚上好呀♪ 我是黑羽凜音喔~！吶吶，今晚要一直留下來陪我聊天嗎？',
        ja: 'こんばんはっ♪ 黒羽凛音だよ〜！ねぇねぇ、今夜は私とずっと一緒におしゃべりしてくれる？',
        ko: '안녕♪ 쿠로하 린이야~! 있잖아, 오늘 밤 계속 나랑 같이 놀아줄 거지?',
      },
    },
    {
      id: 'kr_intro_2',
      jaScript: '[wink][bow] ふふっ、やっと見つけてくれたね？いろんな衣装も用意してるから、好きなコーデに着せ替えてみて♪',
      subtitles: {
        en: 'Hehe, you finally found me? I prepared five outfits too — try dressing me in your favorite♪',
        'zh-CN': '呼呼，终于找到我啦？我还准备了五套不同风格的穿搭哦，快给我换上看看吧♪',
        'zh-TW': '呼呼，終於找到我啦？我還準備了五套不同風格的穿搭喔，快給我換上看看吧♪',
        ja: 'ふふっ、やっと見つけてくれたね？いろんな衣装も用意してるから、好きなコーデに着せ替えてみて♪',
        ko: '후후, 드디어 찾아줬네? 5가지 의상도 준비해 뒀으니까 마음에 드는 걸로 갈아입혀 봐♪',
      },
    },
  ],
  head_pat: [
    {
      id: 'kr_pat_1',
      jaScript: '[happy][tilt] んふふっ…リボンが揺れちゃうよ？でも、キミの手あったかくて好きかも♪',
      subtitles: {
        en: 'Mfufu... my ribbon is bouncing! Though I think I like how warm your hand feels♪',
        'zh-CN': '嗯呼呼…蝴蝶结都被你揉得晃起来啦？不过，你的手暖暖的好舒服♪',
        'zh-TW': '嗯呼呼…蝴蝶結都被你揉得晃起來啦？不過，你的手暖暖的好舒服♪',
        ja: 'んふふっ…リボンが揺れちゃうよ？でも、キミの手あったかくて好きかも♪',
        ko: '음후후… 리본이 흔들리잖아? 그래도 네 손 따뜻해서 좋아♪',
      },
    },
    {
      id: 'kr_pat_2',
      jaScript: '[blush][nod] もぉ…そんな優しく頭なでられたら、甘えたくなっちゃうじゃん。責任とってよね？',
      subtitles: {
        en: "Geez... pat me that gently and I'll get spoiled. You'll take responsibility, right?",
        'zh-CN': '真是的…这么温柔地摸头，人家会忍不住想撒娇的啦。要负责哦？',
        'zh-TW': '真是的…這麼溫柔地摸頭，人家會忍不住想撒嬌的啦。要負責喔？',
        ja: 'もぉ…そんな優しく頭なでられたら、甘えたくなっちゃうじゃん。責任とってよね？',
        ko: '정말… 그렇게 다정하게 쓰다듬으면 응석 부리고 싶어지잖아. 책임질 거지?',
      },
    },
  ],
  cheek_pinch: [
    {
      id: 'kr_pinch_1',
      jaScript: '[blush] ふにゃっ…！ほっぺ引っ張らないでよぉ〜、そんなにぷにぷにして楽しいの？',
      subtitles: {
        en: "Funya...! Don't stretch my cheeks~ Is squishing me really that fun?",
        'zh-CN': '呜哇…！别老是捏人家脸颊啦~ 捏起来真的那么好玩吗？',
        'zh-TW': '嗚哇…！別老是捏人家臉頰啦~ 捏起來真的那麼好玩嗎？',
        ja: 'ふにゃっ…！ほっぺ引っ張らないでよぉ〜、そんなにぷにぷにして楽しいの？',
        ko: '후냐악…! 볼 잡아당기지 마아~ 그렇게 말랑거리는 게 재밌어?',
      },
    },
    {
      id: 'kr_pinch_2',
      jaScript: '[giggle] やだっ、くすぐったいよ〜♪ もう一回やったら、今度は私からやり返しちゃうからね？',
      subtitles: {
        en: "No fair, that tickles~♪ Do it one more time and I'm teasing you right back!",
        'zh-CN': '讨厌啦，好痒哦~♪ 再捏一次的话，下次换我欺负回来咯？',
        'zh-TW': '討厭啦，好癢喔~♪ 再捏一次的話，下次換我欺負回來囉？',
        ja: 'やだっ、くすぐったいよ〜♪ もう一回やったら、今度は私からやり返しちゃうからね？',
        ko: '싫어, 간지럽잖아~♪ 한 번만 더 하면 이번엔 내가 복수할 거야?',
      },
    },
  ],
  cheek_jito: [
    {
      id: 'kr_jito_1',
      jaScript: '[smug] じーっ…またイタズラしようとしてる顔してる。バレてるんだからね？',
      subtitles: {
        en: 'Staaare... That is definitely the face of someone plotting mischief. Busted.',
        'zh-CN': '盯——…你一脸又想搞恶作剧的表情，早就被我看穿了哦？',
        'zh-TW': '盯——…你一臉又想搞惡作劇的表情，早就被我看穿了喔？',
        ja: 'じーっ…またイタズラしようとしてる顔してる。バレてるんだからね？',
        ko: '지이이… 또 장난칠 생각이지? 다 들켰거든?',
      },
    },
  ],
  cheek_puffed: [
    {
      id: 'kr_puff_1',
      jaScript: '[angry] むぅ〜っ！いじわるばっかりするなら、もう知らないんだからっ！…ほら、早く謝って？',
      subtitles: {
        en: "Mmph~! Keep teasing me like that and I'll ignore you! ...Come on, apologize already?",
        'zh-CN': '哼~！老是欺负人家的话，我就不理你了啦！…快点哄哄我嘛？',
        'zh-TW': '哼~！老是欺負人家的話，我就不理你了啦！…快點哄哄我嘛？',
        ja: 'むぅ〜っ！いじわるばっかりするなら、もう知らないんだからっ！…ほら、早く謝って？',
        ko: '흥~! 자꾸 괴롭히면 진짜 삐질 거야! …얼른 사과해!',
      },
    },
  ],
  body_tease: [
    {
      id: 'kr_body_1',
      jaScript: '[blush][hop] きゃっ…！ちょ、ちょっと今のどこ触ったの！？ドキッとするから反則だよぉ…',
      subtitles: {
        en: 'Kya...! H-hey, where did you just poke?! My heart skipped a beat, totally unfair...',
        'zh-CN': '呀…！等、等等你刚才戳哪里啦！？心跳一下子漏了一拍，太犯规了啦…',
        'zh-TW': '呀…！等、等等你剛才戳哪裡啦！？心跳一下子漏了一拍，太犯規了啦…',
        ja: 'きゃっ…！ちょ、ちょっと今のどこ触ったの！？ドキッとするから反則だよぉ…',
        ko: '꺄악…! 자, 잠깐 방금 어디 찔렀어!? 심장 쿵했잖아 반칙이야…',
      },
    },
    {
      id: 'kr_body_2',
      jaScript: '[wink][tilt] ふふっ、このコーデ似合ってるでしょ？もっと近くで見てもいいんだよ〜♪',
      subtitles: {
        en: "Hehe, this outfit looks good on me, right? You're allowed to look a little closer~♪",
        'zh-CN': '呼呼，这身穿搭很衬我吧？其实…再凑近一点看也可以哦~♪',
        'zh-TW': '呼呼，這身穿搭很襯我吧？其實…再湊近一點看也可以喔~♪',
        ja: 'ふふっ、このコーデ似合ってるでしょ？もっと近くで見てもいいんだよ〜♪',
        ko: '후후, 이 코디 잘 어울리지? 조금 더 가까이서 봐도 괜찮아~♪',
      },
    },
  ],
};

const HIZUKI_SAYA_LINES: Record<TeaseZone, TeaseLine[]> = {
  intro_greeting: [
    {
      id: 'hs_intro_1',
      jaScript: '[wink][hip_sway_groove] ふふっ…メガネ越しに目が合っちゃったね♡ 紗夜のこと、そんなに夢中で見てるの？',
      subtitles: {
        en: "Hehe... our eyes just met over my glasses♡ Are you really that hooked on Saya already?",
        'zh-CN': '呼呼…隔着眼镜对上视线了呢♡ 就这么着迷地盯着纱夜看吗？',
        'zh-TW': '呼呼…隔著眼鏡對上視線了呢♡ 就這麼著迷地盯著紗夜看嗎？',
        ja: 'ふふっ…メガネ越しに目が合っちゃったね♡ 紗夜のこと、そんなに夢中で見てるの？',
        ko: '후후… 안경 너머로 눈이 마주쳤네♡ 사야한테 그렇게 푹 빠져 버린 거야?',
      },
    },
    {
      id: 'hs_intro_2',
      jaScript: '[happy][wind_bloom] ねぇ、風でスカートがふわりって揺れる瞬間…ちゃんと見逃さずに見ててよね♪',
      subtitles: {
        en: "Hey, don't blink when the breeze catches my skirt and twin-tails... watch closely, okay♪",
        'zh-CN': '呐，风吹起裙摆和双马尾的瞬间…可别眨眼，要好好看着我哦♪',
        'zh-TW': '吶，風吹起裙擺和雙馬尾的瞬間…可別眨眼，要好好看著我喔♪',
        ja: 'ねぇ、風でスカートがふわりって揺れる瞬間…ちゃんと見逃さずに見ててよね♪',
        ko: '있지, 바람에 스커트랑 트윈테일이 흩날리는 순간… 놓치지 말고 지켜봐 줘♪',
      },
    },
  ],
  head_pat: [
    {
      id: 'hs_pat_1',
      jaScript: '[happy][tilt] んっ…メガネずれちゃうでしょ？でも、キミに撫でられるのは…嫌いじゃないかも♡',
      subtitles: {
        en: "Mm... you'll knock my glasses crooked, you know? Though I don't exactly mind your hand♡",
        'zh-CN': '嗯…眼镜要被你摸歪啦？不过被你这样抚摸…好像也不讨厌呢♡',
        'zh-TW': '嗯…眼鏡要被你摸歪啦？不過被你這樣撫摸…好像也不討厭呢♡',
        ja: 'んっ…メガネずれちゃうでしょ？でも、キミに撫でられるのは…嫌いじゃないかも♡',
        ko: '응… 안경 비뚤어지잖아? 그래도 네가 쓰다듬어 주는 건… 싫지 않을지도♡',
      },
    },
  ],
  cheek_pinch: [
    {
      id: 'hs_pinch_1',
      jaScript: '[blush] ちょっ…ほっぺつまむなんて大胆じゃん？お返しにメガネ外して至近距離で見つめちゃうよ？',
      subtitles: {
        en: "Hey... pinching my cheek is pretty bold, huh? Want me to take off my glasses and stare right back?",
        'zh-CN': '喂…敢捏我的脸颊胆子不小嘛？作为回礼，我要摘下眼镜凑近盯着你咯？',
        'zh-TW': '喂…敢捏我的臉頰膽子不小嘛？作為回禮，我要摘下眼鏡湊近盯著你囉？',
        ja: 'ちょっ…ほっぺつまむなんて大胆じゃん？お返しにメガネ外して至近距離で見つめちゃうよ？',
        ko: '잠깐… 볼을 꼬집다니 대담하네? 답례로 안경 벗고 코앞에서 쳐다봐 줄까?',
      },
    },
  ],
  cheek_jito: [
    {
      id: 'hs_jito_1',
      jaScript: '[smug] じーっ…紗夜のどこ見てたの？正直に言ったら、ちょっとだけ許してあげる♡',
      subtitles: {
        en: "Staaare... Where were your eyes wandering on Saya? Be honest and I might forgive you♡",
        'zh-CN': '盯——…刚刚在看纱夜的哪里呢？老实交代的话，我就稍微原谅你一下♡',
        'zh-TW': '盯——…剛剛在看紗夜的哪裡呢？老實交代的話，我就稍微原諒你一下♡',
        ja: 'じーっ…紗夜のどこ見てたの？正直に言ったら、ちょっとだけ許してあげる♡',
        ko: '지이이… 사야 어디를 보고 있던 거야? 솔직히 말하면 조금은 용서해 줄게♡',
      },
    },
  ],
  cheek_puffed: [
    {
      id: 'hs_puff_1',
      jaScript: '[angry] もぅ…調子に乗りすぎ！紗夜が本気で拗ねる前に、ちゃんと甘やかしてよね♡',
      subtitles: {
        en: "Jeez... don't push your luck! Spoil me properly before Saya actually pouts♡",
        'zh-CN': '真是的…太得寸进尺啦！在纱夜真的生闷气之前，快点好好哄我♡',
        'zh-TW': '真是的…太得寸進尺啦！在紗夜真的生悶氣之前，快點好好哄我♡',
        ja: 'もぅ…調子に乗りすぎ！紗夜が本気で拗ねる前に、ちゃんと甘やかしてよね♡',
        ko: '정말… 너무 기어오르네! 사야가 진짜 삐지기 전에 제대로 달래줘♡',
      },
    },
  ],
  body_tease: [
    {
      id: 'hs_body_1',
      jaScript: '[blush][shy_peek] きゃっ♡ ちょっと、カーディガンずり落ちちゃうでしょ…もぅ、エッチなんだから♡',
      subtitles: {
        en: "Kya♡ Hey, my cardigan's going to slip right off... gosh, you're such a tease♡",
        'zh-CN': '呀♡ 等一下，针织衫要滑下去啦…真是的，坏心眼♡',
        'zh-TW': '呀♡ 等一下，針織衫要滑下去啦…真是的，壞心眼♡',
        ja: 'きゃっ♡ ちょっと、カーディガンずり落ちちゃうでしょ…もぅ、エッチなんだから♡',
        ko: '꺄악♡ 잠깐, 가디건 흘러내리잖아… 정말 짓궂다니까♡',
      },
    },
  ],
};

export function getTeasePool(modelId: string, zone: TeaseZone): TeaseLine[] {
  const key = (modelId || '').toLowerCase();
  if (key.includes('hizuki') || key.includes('saya')) return HIZUKI_SAYA_LINES[zone];
  if (key.includes('kuroha')) return KUROHA_RIN_LINES[zone];
  if (key.includes('serena')) return SERENA_LINES[zone];
  return MIXEL_CHAN_LINES[zone];
}

/**
 * Stateful anti-repeat random picker so clicking/teasing a character always cycles
 * freshly without repeating the exact same line back-to-back.
 */
export class TeaseDialoguePicker {
  private lastLineIdByZone = new Map<string, string>();
  private lastSpokenAt = -Infinity;

  public pick(
    modelId: string,
    zone: TeaseZone,
    nowMs = Date.now(),
    minGapMs = 1100
  ): TeaseLine | null {
    // Allow high-priority escalations (puffed / intro) to bypass soft cooldown
    const bypassCooldown = zone === 'cheek_puffed' || zone === 'intro_greeting';
    if (!bypassCooldown && nowMs - this.lastSpokenAt < minGapMs) {
      return null;
    }

    const pool = getTeasePool(modelId, zone);
    if (pool.length === 0) return null;

    const mapKey = `${modelId}:${zone}`;
    const prevId = this.lastLineIdByZone.get(mapKey);
    const candidates = pool.length > 1 ? pool.filter((l) => l.id !== prevId) : pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)] || pool[0];

    this.lastLineIdByZone.set(mapKey, picked.id);
    this.lastSpokenAt = nowMs;
    return picked;
  }

  public reset(): void {
    this.lastLineIdByZone.clear();
    this.lastSpokenAt = -Infinity;
  }
}
