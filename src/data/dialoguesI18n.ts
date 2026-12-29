import { DialogueLine } from '../types/game';
import { Language } from '../engine/settings';
import { getLanguage } from '../engine/i18n';
import { V112_DIALOGUES } from './dialogues';

const EN_DIALOGUES: Record<string, DialogueLine[]> = {
  fairy_0f_intro: [
    { speaker: 'Fairy', sprite: 'fairy', text: '…Hey, brave warrior, you’re finally awake!' },
    { speaker: 'Hero', sprite: 'hero', text: 'Ngh… Where am I? Who are you? I remember heading into the Magic Tower to save the Princess…' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'I am the guardian fairy of this spire. A monster ambushed you at the entrance and knocked you out, so I dragged you here to hide.' },
    { speaker: 'Hero', sprite: 'hero', text: 'Blast it… Thank you for saving me! What happened to the Princess?' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'The Demon King dragged her deep into the tower. Right now you are wounded, and your blade and shield have lost their strength—you cannot face him yet.' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'Take these three keys [Yellow, Blue, Red]. On 1F in the southwest corner lies the [Sacred Emblem]—with it you can see every monster’s strength.' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'Also, I lost my [Lucky Cross] somewhere on 9F. Bring it back to me and I will grant you the ancient fairy blessing to boost your power!' },
    { speaker: 'Hero', sprite: 'hero', text: 'Understood! No matter what monsters await, I will recover your Cross and rescue the Princess!' },
  ],
  fairy_0f_cross: [
    { speaker: 'Hero', sprite: 'hero', text: 'Fairy, look! I found your [Lucky Cross] on 9F!' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'Wonderful! That really is my sacred Cross… I can’t believe you fought through so many monsters to bring it back.' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'Close your eyes and receive the blessing of the fairies—I shall raise your current HP, ATK, and DEF by one-third!' },
    { speaker: 'Hero', sprite: 'hero', text: 'Such warm light… I feel power surging through me! Thank you, Fairy—now onward to the top!' },
  ],
  fairy_0f_repeat: [
    { speaker: 'Fairy', sprite: 'fairy', text: 'The higher you climb, the deadlier the monsters grow. Use the [Sacred Emblem], altars, and sages wisely to plan your route.' },
  ],
  fairy_0f_ice_wand: [
    { speaker: 'Hero', sprite: 'hero', text: 'Fairy, a mysterious elder on 16F entrusted this [Mystery Relic] to me and told me to bring it to you.' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'Th-this is… a sacred vessel holding ancient frost! I can’t believe the sage on 16F gave it to you!' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'Behold—I awaken its true form: the [Ice Wand], one of the Three Sacred Wands!' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'Remember: once you defeat the Nether Demon King on 21F, the hidden sanctum above will open. Come find me on 22F!' },
  ],
  thief_4f_intro: [
    { speaker: 'Thief', sprite: 'thief', text: 'Hey there, hero! About time someone showed up—I thought I’d rot in this cursed tower forever!' },
    { speaker: 'Hero', sprite: 'hero', text: 'Were you captured by monsters too? I cleared the guards outside; you can slip out now.' },
    { speaker: 'Thief', sprite: 'thief', text: 'Haha, I never forget a favor! Lockpicking and secret walls are my specialty—I’ll head down to [2F] and open both hidden doors trapping the Elder and Merchant!' },
    { speaker: 'Thief', sprite: 'thief', text: 'One more hot tip: if you find the legendary [Star Hammer] on 12F, bring it back to me.' },
    { speaker: 'Thief', sprite: 'thief', text: 'With that hammer, I can smash right through the sealed stone wall blocking the Princess’s chamber on [18F]!' },
    { speaker: 'Hero', sprite: 'hero', text: 'Deal! I’ll come straight back once I have the Star Hammer.' },
  ],
  thief_4f_hammer: [
    { speaker: 'Hero', sprite: 'hero', text: 'Hey, I brought back the [Star Hammer] from 12F!' },
    { speaker: 'Thief', sprite: 'thief', text: 'Whoa, the real Star Hammer! Watch a master at work—I’ve already tunneled through and smashed open the sealed wall on [18F]!' },
    { speaker: 'Thief', sprite: 'thief', text: 'Whew… the upper floors are getting way too creepy even for me. Job done—I’m outta here. Good luck, hero!' },
  ],
  thief_4f_wait: [
    { speaker: 'Thief', sprite: 'thief', text: 'I already opened the hidden doors on 2F—go check on the Elder and Merchant! Bring me the [Star Hammer] from 12F when you find it.' },
  ],
  elder_2f_sword: [
    { speaker: 'Mysterious Elder', sprite: 'elder', text: 'Cough… Thank you for freeing me, young one! The merchant and I were locked in here by the Demon King’s minions for so long.' },
    { speaker: 'Mysterious Elder', sprite: 'elder', text: 'I am too old to wield a blade now. Take my lifelong companion—this [Steel Sword (ATK +30)]. May it cleave every obstacle ahead!' },
    { speaker: 'Hero', sprite: 'hero', text: 'Thank you, sir! A finely balanced blade—I will put it to good use!' },
  ],
  merchant_2f_shield: [
    { speaker: 'Mysterious Merchant', sprite: 'merchant', text: 'Oh, thank goodness for you, brave knight! Without you and that thief, I’d never have made it out.' },
    { speaker: 'Mysterious Merchant', sprite: 'merchant', text: 'Please take this prized [Steel Shield (DEF +30)] as my thanks! Remember: in the Magic Tower, defense often saves your life more than offense!' },
  ],
  elder_16f_wand: [
    { speaker: 'Mysterious Elder', sprite: 'elder', text: 'Hold, young warrior… To fight your way all the way to 16F proves your strength and resolve.' },
    { speaker: 'Hero', sprite: 'hero', text: 'Sir, what are you doing up here alone? The Crimson Lord’s domain is just ahead!' },
    { speaker: 'Mysterious Elder', sprite: 'elder', text: 'I have been waiting for someone worthy to inherit this relic. Take it—the [Mystery Relic] I have guarded for years.' },
    { speaker: 'Mysterious Elder', sprite: 'elder', text: 'Bring it back to the guardian fairy on 0F. She will awaken its dormant wand power and reveal the true path beyond 21F…' },
    { speaker: 'Hero', sprite: 'hero', text: 'The Mystery Relic and the Fairy on 0F… I won’t forget. Thank you!' },
  ],
  princess_18f: [
    { speaker: 'Hero', sprite: 'hero', text: 'Princess! I finally found you! Are you hurt? Come, let’s escape this tower!' },
    { speaker: 'Princess', sprite: 'princess', text: 'Brave warrior… you really fought all this way for me! I am so relieved to see you safe.' },
    { speaker: 'Princess', sprite: 'princess', text: 'But… I cannot leave with you yet. The Demon King still rules the summit—so long as he lives, the kingdom will never know peace!' },
    { speaker: 'Hero', sprite: 'hero', text: 'He’s just above us? Then I will go end him once and for all!' },
    { speaker: 'Princess', sprite: 'princess', text: 'I triggered the hidden switch in this room—a secret staircase to [19F] has opened in the southeast corner. Please come back alive!' },
  ],
  princess_18f_repeat: [
    { speaker: 'Princess', sprite: 'princess', text: 'The hidden stairs to 19F are open. The Demon King still waits above—please come back safely!' },
  ],
  fairy_22f_after_dragon: [
    { speaker: 'Fairy', sprite: 'fairy', text: 'You have vanquished the Ancient Dragon! Return to 18F to escort the Princess out and end this nightmare.' },
  ],
  boss_21f_normal_end: [
    { speaker: 'Nether Demon King', sprite: 'boss', text: 'Gah… Insolent mortal! Defeated by your blade…' },
    { speaker: 'Hero', sprite: 'hero', text: 'The Nether Demon King has fallen! The crisis is over—now I can escort the Princess on 18F back to the capital!' },
  ],
  boss_21f_defeated: [
    { speaker: 'Nether Demon King', sprite: 'boss', text: 'Gah… Insolent mortal! How did a mere human shatter my nether armor…' },
    { speaker: 'Hero', sprite: 'hero', text: 'It’s over, Demon King! Your reign over this tower ends now!' },
    { speaker: 'Nether Demon King', sprite: 'boss', text: 'Hahahaha… Over? How naive! Did you think I was the true master of the Magic Tower?' },
    { speaker: 'Nether Demon King', sprite: 'boss', text: 'Climb the stairs behind me to [22F] and see for yourself… The [Blood Shadow] slumbering in the abyss is the true nightmare!' },
  ],
  fairy_22f_need_wands: [
    { speaker: 'Fairy', sprite: 'fairy', text: 'You truly defeated the Nether Demon King! I knew you could do it!' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'Yet as he warned, the true crisis remains… At the end of this tower’s abyss slumbers a far greater horror: the [Blood Shadow].' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'To break the abyssal seal, gather all three ancient wands: the [Fire Wand] on 23F west, the [Heart Wand] on 25F east, and the [Ice Wand] from 16F.' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'Return to me once all three wands are yours, and I shall open the gate to the Final Sanctum!' },
  ],
  boss_16f_intro: [
    { speaker: 'Crimson Lord', sprite: 'boss', text: 'Halt! Reaching 16F is no small feat for a human.' },
    { speaker: 'Hero', sprite: 'hero', text: 'You must be the Crimson Lord. Release the Princess and step aside!' },
    { speaker: 'Crimson Lord', sprite: 'boss', text: 'Hmph, arrogant fool! If you want to see her, get past me first!' },
  ],
  boss_19f_intro: [
    { speaker: 'Nether Demon King', sprite: 'boss', text: 'So you made it this far, hero… even the Crimson Lord fell to your sword.' },
    { speaker: 'Hero', sprite: 'hero', text: 'Nether Demon King! Is this the end of the Magic Tower?' },
    { speaker: 'Nether Demon King', sprite: 'boss', text: 'Hahahaha, this is merely a test! Show me if you’re worthy of stepping onto the 21F throne!' },
  ],
  dragon_seal_24f: [
    { speaker: 'Hero', sprite: 'hero', text: 'All three wands are glowing in unison… The ancient iron gate unlocked by itself!' },
    { speaker: 'Hero', sprite: 'hero', text: '(A thunderous dragon roar shakes the abyss… The [Blood Shadow] in the Final Sanctum has awakened as the [Ancient Dragon]!)' },
  ],
  fairy_22f_ready: [
    { speaker: 'Hero', sprite: 'hero', text: 'Fairy! Ice Wand, Fire Wand, Heart Wand—I have gathered all three!' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'Incredible… The three holy lights are resonating to shatter the dark barrier!' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'Go forth, legendary hero! I will transport you to the [Final Sanctum] to vanquish the [Blood Shadow] and bring dawn to the kingdom!' },
  ],
  fairy_22f_dragon_ready: [
    { speaker: 'Fairy', sprite: 'fairy', text: 'You broke the ancient 24F seal with the three wands… The legendary [Ancient Dragon] of the abyss has awakened!' },
    { speaker: 'Hero', sprite: 'hero', text: 'Blood Shadow or Ancient Dragon—I am ready. Send me in!' },
    { speaker: 'Fairy', sprite: 'fairy', text: 'May victory be yours, true Dragonslayer! Step into the [Final Sanctum] for the final battle!' },
  ],
  ending_normal_shadow: [
    { speaker: 'Hero', sprite: 'hero', text: 'Princess, I’m back. The Blood Shadow has fallen.' },
    { speaker: 'Princess', sprite: 'princess', text: 'Brave warrior… thank you for keeping your promise! Let us leave this tower and return to the capital.' },
  ],
  shadow_26f_defeated: [
    { speaker: 'Hero', sprite: 'hero', text: 'Phew… The Blood Shadow has finally fallen. The gloom over the tower is lifting…' },
    { speaker: 'Hero', sprite: 'hero', text: 'Every threat is gone. Now I can return to 18F, pick up the Princess, and leave this tower behind.' },
  ],
  dragon_26f_defeated: [
    { speaker: 'Hero', sprite: 'hero', text: 'Phew… It is finally over. Even the legendary Ancient Dragon has fallen before my blade!' },
    { speaker: 'Hero', sprite: 'hero', text: 'Through the crypt of the fallen and the King’s Treasury, the curse is broken at last—true dawn has arrived!' },
  ],
  ending_true_dragon: [
    { speaker: 'Hero', sprite: 'hero', text: 'Princess, I’m back. Both the Nether Demon King and the Ancient Dragon have fallen.' },
    { speaker: 'Princess', sprite: 'princess', text: 'You truly kept your word… and returned to me safely! Thank you, my hero!' },
    { speaker: 'Princess', sprite: 'princess', text: 'Come, let us leave this nightmarish spire—the bells of the capital await our triumphant return!' },
  ],
  b5f_thief_need_pick: [
    { speaker: 'Thief', sprite: 'thief', text: 'Yo, didn’t expect you to make it down here! See those thick obsidian walls on both sides? Behind them lies the legendary [King’s Treasury]!' },
    { speaker: 'Thief', sprite: 'thief', text: 'Too bad my usual tools can’t even scratch this stone… Word is an [Abyssal Breaching Pick] is guarded behind a tough elite past the Red Door on B6F.' },
    { speaker: 'Thief', sprite: 'thief', text: 'Go grab that pickaxe on B6F and bring it back to me—I’ll smash both treasury walls wide open for you!' },
  ],
  b2f_thief_treasury: [
    { speaker: 'Thief', sprite: 'thief', text: 'No way, you actually pried the [Abyssal Breaching Pick] away from those B6F monsters! Step back and watch a master at work—!' },
    { speaker: 'Thief', sprite: 'thief', text: 'BOOM!! Both walls of the [King’s Treasury] are wide open! The Godslayer Blade, Eternal Star Shield, and royal relics are all yours!' },
    { speaker: 'Thief', sprite: 'thief', text: 'Grab everything you need and head down. The deeper floors below give me the chills—you’re on your own from here!' },
  ],
  b2f_thief_repeat: [
    { speaker: 'Thief', sprite: 'thief', text: 'I already smashed open both walls of the [King’s Treasury]. Take whatever relics you need—the rest is up to you!' },
  ],
  b1f_enter: [
    { speaker: 'Hero', sprite: 'hero', text: '…The air reeks of ash and rusted iron. Even down here beneath the spire, a faint ember still refuses to die.' },
    { speaker: 'Mysterious Elder', sprite: 'elder', text: '…Heh. Another stray who turned away from a hollow triumph? Since you have fallen this far, rest beside the dying coals.' },
  ],
  b1f_elder_intro: [
    { speaker: 'Mysterious Elder', sprite: 'elder', text: 'The spire above is a stage built for heroes. This pit below keeps only the souls that refuse to close their eyes.' },
    { speaker: 'Mysterious Elder', sprite: 'elder', text: 'Bring me the stray experience torn from those husks… So long as your soul has not gone hollow, strength still has its price. …Heh heh.' },
  ],
  b1f_merchant_buy_intro: [
    { speaker: 'Mysterious Merchant', sprite: 'merchant', text: 'Well, well… still breathing, and carrying gold into the dark? Rare sight. Thought I was the last fool counting coins down here.' },
    { speaker: 'Mysterious Merchant', sprite: 'merchant', text: 'Every locked door below hides the leavings of those who came before. Need keys, just ask—the dead have no use for coin. Hee hee…' },
  ],
  b1f_merchant_sell_intro: [
    { speaker: 'Mysterious Merchant', sprite: 'merchant', text: 'Shh… Hear those chains dragging in the dark below? Every one of them clutched their keys tight, and never climbed back out.' },
    { speaker: 'Mysterious Merchant', sprite: 'merchant', text: 'Trade your spare keys for gold and offer it at the altar. Down here, a sliver more strength is all that keeps you from going hollow.' },
  ],
  b4f_princess_rescue: [
    { speaker: 'Princess', sprite: 'princess', text: '…The blade has finally stilled. That tireless husk that swung for a hundred years… may at last know rest.' },
    { speaker: 'Hero', sprite: 'hero', text: 'Princess… You are the true Princess. Then the one waiting on the 18th floor was…?' },
    { speaker: 'Princess', sprite: 'princess', text: 'A hollow phantom woven of soft light and illusion. The true master of this spire crafted that gentle lie so climbing heroes would lay down their steel and smile at a false victory.' },
    { speaker: 'Princess', sprite: 'princess', text: 'Every hero who took her hand had their soul drained the instant they left the tower, their shells cast down into this crypt. The nightmare you just slew… was the First Hero who faltered at the summit a century ago.' },
    { speaker: 'Princess', sprite: 'princess', text: 'Bound by his lingering obsession, I could only watch hero after hero fall into the cycle… until your blade severed this endless nightmare.' },
    { speaker: 'Hero', sprite: 'hero', text: '…Wait! The entire tower is trembling violently—!' },
    { speaker: 'Princess', sprite: 'princess', text: 'With the First Hero’s shackles broken, the ancient iron gate near the very top of the spire is stirring and groaning open. The true calamity still slumbers at the summit. Go, Hero—bear the strength forged in this abyss back to the top, and unseal that final gate!' },
  ],
};

const JA_DIALOGUES: Record<string, DialogueLine[]> = {
  fairy_0f_intro: [
    { speaker: '妖精', sprite: 'fairy', text: '……ねえ、勇敢な戦士さん、やっと目が覚めたのね！' },
    { speaker: '勇者', sprite: 'hero', text: 'うっ……ここはどこだ？ 君は？ 俺は姫を救うために魔法の塔へ挑んだはず……' },
    { speaker: '妖精', sprite: 'fairy', text: '私はこの塔の守護妖精。さっき入口の魔物に不意打ちされて気絶していたあなたを、ここまで運んで匿ったの。' },
    { speaker: '勇者', sprite: 'hero', text: 'くそっ……助けてくれてありがとう！ それで、姫はどうなったんだ？' },
    { speaker: '妖精', sprite: 'fairy', text: '姫様は魔王に塔の奥深くへ連れ去られたわ。でも今のあなたは傷つき、剣も盾も力を失っている……このままでは魔王に敵わない。' },
    { speaker: '妖精', sprite: 'fairy', text: 'まず【黄・青・赤の三つの鍵】を託すわ。1階の南西に【聖光徽】があるから、それを手に入れれば魔物の強さを見抜けるようになるわよ。' },
    { speaker: '妖精', sprite: 'fairy', text: 'それと、9階で【幸運の十字架】を落としてしまったの。見つけてきてくれたら、妖精の祝福であなたの力を大きく高めてあげる！' },
    { speaker: '勇者', sprite: 'hero', text: 'わかった！ どんな強敵がいようと、十字架を取り戻し、必ず姫を救い出してみせる！' },
  ],
  fairy_0f_cross: [
    { speaker: '勇者', sprite: 'hero', text: '妖精、見てくれ！ 9階で【幸運の十字架】を取り戻してきたぞ！' },
    { speaker: '妖精', sprite: 'fairy', text: 'すごい！ 間違いなく私の聖なる十字架よ……本当に魔物を突破して持ってきてくれたのね。' },
    { speaker: '妖精', sprite: 'fairy', text: '目を閉じて、古き妖精の祝福を受けて——あなたの今のHP・攻撃力・防御力をすべて3分の1引き上げるわ！' },
    { speaker: '勇者', sprite: 'hero', text: '温かい光だ……全身に力がみなぎる！ ありがとう妖精、さあ頂上を目指すぞ！' },
  ],
  fairy_0f_repeat: [
    { speaker: '妖精', sprite: 'fairy', text: '上の階へ行くほど魔物は凶悪になるわ。無理に突っ込まず、【聖光徽】や祭壇・賢者を活かしてルートを考えてね。' },
  ],
  fairy_0f_ice_wand: [
    { speaker: '勇者', sprite: 'hero', text: '妖精、16階の謎の老人からこの【神秘の宝物】を君に渡すよう託されたんだ。' },
    { speaker: '妖精', sprite: 'fairy', text: 'こ、これは……古の氷の力が眠る聖器！ 16階の賢者があなたに託したというの！？' },
    { speaker: '妖精', sprite: 'fairy', text: '見て——真の姿を呼び覚ますわ！ これこそ三大霊杖のひとつ【氷の霊杖】よ！' },
    { speaker: '妖精', sprite: 'fairy', text: '覚えておいて。21階の冥霊魔王を倒せば、塔の上の真の聖域が開かれるわ。その時は22階で待っているから！' },
  ],
  thief_4f_intro: [
    { speaker: '盗賊', sprite: 'thief', text: 'おっ、勇者さん！ やっと来てくれたか、この呪われた塔に閉じ込められて途方に暮れてたんだ！' },
    { speaker: '勇者', sprite: 'hero', text: '君も魔物に捕まっていたのか？ 外の衛兵は片付けたから、今のうちに逃げられるぞ。' },
    { speaker: '盗賊', sprite: 'thief', text: 'はは、命の恩は忘れねえぜ！ 俺の特技は鍵開けと隠し扉破り——お礼に【2階】の老人と商人が閉じ込められた隠し扉を開けておいてやるよ！' },
    { speaker: '盗賊', sprite: 'thief', text: 'それと極上の情報だ。12階に眠る伝説の【星光の神槌】を見つけたら、俺のところへ持ってきてくれ。' },
    { speaker: '盗賊', sprite: 'thief', text: 'それさえあれば、【18階】の姫の部屋を塞ぐ石壁をぶち抜いて通れるようにしてやるぜ！' },
    { speaker: '勇者', sprite: 'hero', text: '頼もしいな！ 星光の神槌を手に入れたらすぐ戻ってくる！' },
  ],
  thief_4f_hammer: [
    { speaker: '勇者', sprite: 'hero', text: '盗賊、12階から【星光の神槌】を持ってきたぞ！' },
    { speaker: '盗賊', sprite: 'thief', text: 'おおっ、本物の星光の神槌じゃねえか！ よし任せな——抜け道を通って【18階】の姫の部屋前の石壁を綺麗にぶち抜いておいたぜ！' },
    { speaker: '盗賊', sprite: 'thief', text: 'ふぅ……上層は俺でもゾッとする気配がしてきた。仕事は完了だ、俺は先にずらかるぜ。武運を祈るよ、勇者さん！' },
  ],
  thief_4f_wait: [
    { speaker: '盗賊', sprite: 'thief', text: '2階の隠し扉はもう開けておいたぜ！ 老人と商人に会ってきな。12階で【星光の神槌】を見つけたらまた来てくれよ！' },
  ],
  elder_2f_sword: [
    { speaker: '謎の老人', sprite: 'elder', text: 'ゴホッ……若者よ、助けてくれて礼を言う！ 隣の商人共々、魔王の手下に長く閉じ込められておったのじゃ。' },
    { speaker: '謎の老人', sprite: 'elder', text: 'わしも老いて剣は振るえぬ。半生を共にしたこの【鋼の剣（攻撃 +30）】を授けよう。前途を切り拓く糧としてくれ！' },
    { speaker: '勇者', sprite: 'hero', text: 'ありがとうございます！ 素晴らしい業物だ、大切に使わせていただきます！' },
  ],
  merchant_2f_shield: [
    { speaker: '謎の商人', sprite: 'merchant', text: 'いやあ、本当に助かりましたぞ勇敢な騎士殿！ あなたと盗賊殿がいなければ危ないところでした。' },
    { speaker: '謎の商人', sprite: 'merchant', text: 'お礼に秘蔵の【鋼の盾（防御 +30）】を差し上げます！ 魔法の塔では攻撃以上に防御が命を救うこともありますぞ！' },
  ],
  elder_16f_wand: [
    { speaker: '謎の老人', sprite: 'elder', text: '待たれよ、若者……16階まで辿り着くとは、見事な実力と覚悟じゃ。' },
    { speaker: '勇者', sprite: 'hero', text: 'ご老人、なぜ一人でここに？ この先は紅衣の魔王の領域です！' },
    { speaker: '謎の老人', sprite: 'elder', text: 'この聖物を継ぐに相応しい者を待っておったのじゃ。受け取れ——長年守り続けた【神秘の宝物】じゃ。' },
    { speaker: '謎の老人', sprite: 'elder', text: '0階の守護妖精へ渡すがよい。眠れる霊杖の力を目覚めさせ、21階の先にある真の運命を開いてくれよう……' },
    { speaker: '勇者', sprite: 'hero', text: '神秘の宝物と0階の妖精……必ず届けます！' },
  ],
  princess_18f: [
    { speaker: '勇者', sprite: 'hero', text: '姫様！ やっと見つけました！ お怪我はありませんか？ さあ、塔から脱出しましょう！' },
    { speaker: '姫', sprite: 'princess', text: '勇者様……本当に私を助けにここまで来てくださったのですね！ 無事で本当に良かった。' },
    { speaker: '姫', sprite: 'princess', text: 'けれど……まだ一緒には行けません。大魔王が頂上に居座る限り、王国に真の平和は訪れないのです！' },
    { speaker: '勇者', sprite: 'hero', text: '大魔王はこの上にいるのですね。わかりました、俺が必ず決着をつけてきます！' },
    { speaker: '姫', sprite: 'princess', text: 'この部屋の仕掛けを動かしました。南東に【19階】へ続く隠し階段が現れたはずです。どうか生きて戻ってきてください！' },
  ],
  princess_18f_repeat: [
    { speaker: '姫', sprite: 'princess', text: '19階への隠し階段は開いています。大魔王が頂上にいます、どうか無事で戻ってきてください！' },
  ],
  fairy_22f_after_dragon: [
    { speaker: '妖精', sprite: 'fairy', text: '太古の魔竜を完全に倒したのね！ 18階へ戻って姫を迎え、この長い悪夢に終止符を打って！' },
  ],
  boss_21f_normal_end: [
    { speaker: '冥霊魔王', sprite: 'boss', text: 'ぐああっ……愚かな人間め！ この我が敗れるとは……' },
    { speaker: '勇者', sprite: 'hero', text: '冥霊魔王は倒れた！ これで18階の姫を迎えて王都へ帰還できる！' },
  ],
  boss_21f_defeated: [
    { speaker: '冥霊魔王', sprite: 'boss', text: 'ぐああっ……愚かな人間め！ たかが人の身で我の冥界魔甲を砕くとは……' },
    { speaker: '勇者', sprite: 'hero', text: 'すべて終わりだ、冥霊魔王！' },
    { speaker: '冥霊魔王', sprite: 'boss', text: 'はははは……終わりだと？ 甘い！ 我がこの塔の真の主だとでも思ったか？' },
    { speaker: '冥霊魔王', sprite: 'boss', text: '背後の階段から【22階】へ行くがいい……深淵に眠る「ブラッドシャドウ」こそが、すべてを呑み込む真の悪夢だ……' },
  ],
  fairy_22f_need_wands: [
    { speaker: '妖精', sprite: 'fairy', text: '本当に冥霊魔王を倒したのね！ あなたならできると信じていたわ！' },
    { speaker: '妖精', sprite: 'fairy', text: 'けれど魔王の言葉通り、真の危機は終わっていない……深淵の果てにさらなる太古の脅威【ブラッドシャドウ】が封印されているの。' },
    { speaker: '妖精', sprite: 'fairy', text: '封印を破るには三つの霊杖が必要よ。西の23階に【炎の霊杖】、東の25階に【心の霊杖】、そして16階の【氷の霊杖】。' },
    { speaker: '妖精', sprite: 'fairy', text: '三つすべて揃えて戻ってきて。最終聖域への扉を開いてあげるわ！' },
  ],
  boss_16f_intro: [
    { speaker: '紅衣の魔王', sprite: 'boss', text: '止まれ！ 16階まで辿り着くとは、なかなかやるではないか。' },
    { speaker: '勇者', sprite: 'hero', text: 'お前が紅衣の魔王か！ 姫を解放し、道を開けろ！' },
    { speaker: '紅衣の魔王', sprite: 'boss', text: 'ふん、身の程知らずめ！ 姫に会いたければ我を倒してみせろ！' },
  ],
  boss_19f_intro: [
    { speaker: '冥霊魔王', sprite: 'boss', text: 'ついにここまで来たか、勇者よ……紅衣の魔王まで討ち果たすとはな。' },
    { speaker: '勇者', sprite: 'hero', text: '冥霊魔王！ ここが魔法の塔の果てか！' },
    { speaker: '冥霊魔王', sprite: 'boss', text: 'ははは、まだ腕試しに過ぎぬ！ 21階の玉座に挑む資格があるか見極めてやろう！' },
  ],
  dragon_seal_24f: [
    { speaker: '勇者', sprite: 'hero', text: '三つの霊杖が同時に強く輝いた……古の封印鉄門が自ら開いたぞ！' },
    { speaker: '勇者', sprite: 'hero', text: '（深淵の彼方から地を揺るがす竜の咆哮が響く……最終聖域の脅威が太古の【魔竜】へと目覚めたようだ！）' },
  ],
  fairy_22f_ready: [
    { speaker: '勇者', sprite: 'hero', text: '妖精！【氷の霊杖】【炎の霊杖】【心の霊杖】——三つすべて揃えたぞ！' },
    { speaker: '妖精', sprite: 'fairy', text: '信じられない……三つの聖光が共鳴して闇の結界を打ち砕いているわ！' },
    { speaker: '妖精', sprite: 'fairy', text: '行って、伝説の勇者よ！【最終聖域】へ転送するわ。ブラッドシャドウを討ち、王国に真の夜明けをもたらして！' },
  ],
  fairy_22f_dragon_ready: [
    { speaker: '妖精', sprite: 'fairy', text: '三霊杖で24階の太古の封印を解いたのね……深淵の伝説【魔竜】が目覚めてしまったわ！' },
    { speaker: '勇者', sprite: 'hero', text: '血影だろうと魔竜だろうと覚悟はできている！ 送ってくれ！' },
    { speaker: '妖精', sprite: 'fairy', text: '武運を祈るわ、真の竜殺しよ！【最終聖域】で最後の決戦に挑んで！' },
  ],
  ending_normal_shadow: [
    { speaker: '勇者', sprite: 'hero', text: '姫様、戻りました。ブラッドシャドウは完全に倒しました。' },
    { speaker: '姫', sprite: 'princess', text: '勇者様……約束を果たしてくださりありがとうございます！ さあ、一緒に王都へ帰りましょう。' },
  ],
  shadow_26f_defeated: [
    { speaker: '勇者', sprite: 'hero', text: 'ふぅ……ブラッドシャドウがついに倒れた。塔を覆っていた闇が晴れていく……' },
    { speaker: '勇者', sprite: 'hero', text: 'これで18階へ戻って姫を迎え、この塔を後にしよう。' },
  ],
  dragon_26f_defeated: [
    { speaker: '勇者', sprite: 'hero', text: 'ふぅ……ついに終わった。伝説の太古の魔竜すら、俺の剣の前に倒れた！' },
    { speaker: '勇者', sprite: 'hero', text: '屍窖と王の宝庫の試練を越え、すべての呪いはここに断ち切られた——真の夜明けが訪れる！' },
  ],
  ending_true_dragon: [
    { speaker: '勇者', sprite: 'hero', text: '姫様、戻りました。冥霊魔王も太古の魔竜も、すべて討ち果たしました。' },
    { speaker: '姫', sprite: 'princess', text: '本当に約束を守って……無事に帰ってきてくださったのですね！ ありがとうございます、勇者様！' },
    { speaker: '姫', sprite: 'princess', text: 'さあ、悪夢のようなこの塔を後にしましょう——王都の鐘が、英雄の凱旋を待っています！' },
  ],
  b5f_thief_need_pick: [
    { speaker: '盗賊', sprite: 'thief', text: 'よお、まさかあんたもここまで降りてくるとはな！ 左右の分厚い黒曜石の壁が見えるか？ あの向こうが伝説の【王の宝庫】だ！' },
    { speaker: '盗賊', sprite: 'thief', text: 'あいにく俺の道具じゃ歯が立たねえ……下のB6階の赤扉の奥、強敵の後ろに【深淵の破壁ツルハシ】が隠されてるって噂だぜ。' },
    { speaker: '盗賊', sprite: 'thief', text: '先にB6階でそのツルハシを奪って持ってきてくれ。そしたら左右の宝庫の壁をまとめてぶち抜いてやるよ！' },
  ],
  b2f_thief_treasury: [
    { speaker: '盗賊', sprite: 'thief', text: 'すげえな、本当にB6階の化け物どもから【深淵の破壁ツルハシ】を奪ってきたのか！ ほら、俺の腕前を見てな——！' },
    { speaker: '盗賊', sprite: 'thief', text: 'ドゴォン！！ よっしゃ、左右の【王の宝庫】の壁をぶち抜いたぜ！ 神殺しの聖剣も永遠の星盾も、全部あんたのもんだ！' },
    { speaker: '盗賊', sprite: 'thief', text: '宝庫の装備を回収したら下へ進みな。この先の深層は背筋が凍るほどヤバい気配がする……俺はここまでだぜ！' },
  ],
  b2f_thief_repeat: [
    { speaker: '盗賊', sprite: 'thief', text: '左右の【王の宝庫】の壁はもうぶち抜いておいたぜ！ 中の神装は好きに持っていって、残りは頼んだぞ！' },
  ],
  b1f_enter: [
    { speaker: '勇者', sprite: 'hero', text: '……灰と錆びた鉄の匂いが漂っている。塔の底の闇に、まだ消えぬ残り火が灯っているとは。' },
    { speaker: '謎の老人', sprite: 'elder', text: '……ふっ。偽りの凱旋を拒んだ迷い人が、また一人か。ここまで堕ちたのだ、まずは残り火の傍で息を整えるがいい。' },
  ],
  b1f_elder_intro: [
    { speaker: '謎の老人', sprite: 'elder', text: '上の塔は英雄のための舞台。だがこの地下は、目を閉じられぬ亡者だけを収める場所だ。' },
    { speaker: '謎の老人', sprite: 'elder', text: '屍から奪った経験の残滓を寄越すがいい……魂が完全に亡者へ堕ちぬうちは、力にはまだ値がつく。……くくく。' },
  ],
  b1f_merchant_buy_intro: [
    { speaker: '謎の商人', sprite: 'merchant', text: 'おや、まだ息があって金貨まで持って降りてくるとはね……珍しい。この暗闇で小銭を数えるのは俺だけかと思ってたよ。' },
    { speaker: '謎の商人', sprite: 'merchant', text: '下の閉ざされた扉の向こうには先人たちの遺品が眠ってる。鍵が要るなら声な——どうせ死人は金を使えないんだ、ひひひ……' },
  ],
  b1f_merchant_sell_intro: [
    { speaker: '謎の商人', sprite: 'merchant', text: 'しっ……下で鎖を引きずる音が聞こえるかい？ あれは昔、鍵を握りしめたまま二度と戻れなかった勇者たちさ。' },
    { speaker: '謎の商人', sprite: 'merchant', text: '余った鍵があるなら金に換えて祭壇に捧げな。ここでは、ほんの少しの力こそが亡者にならぬ唯一の頼みだ。' },
  ],
  b4f_princess_rescue: [
    { speaker: '姫', sprite: 'princess', text: '……剣が止みましたね。百年ものあいだ休むことなく刃を振るい続けたあの骸も……ようやく安らかに眠れるのですね。' },
    { speaker: '勇者', sprite: 'hero', text: '姫様……あなたが本当の姫様だったのか。では、18階にいたあの姫は一体……？' },
    { speaker: '姫', sprite: 'princess', text: '淡い光と幻想で編まれた虚ろな傀儡にすぎません。塔の真の主は、頂へ迫る勇者に剣を置かせ、偽りの勝利に酔わせるため、あの優しい嘘を用意したのです。' },
    { speaker: '姫', sprite: 'princess', text: '彼女の手を取って塔を去ろうとした者は皆、その瞬間に魂を吸い尽くされ、この地下屍窖を彷徨う傀儡へと落とされました。先ほどあなたの剣に倒れた者こそ……百年前、最初にこの塔へ挑み、終点で揺らいだ『始まりの勇者』なのです。' },
    { speaker: '姫', sprite: 'princess', text: '私は彼の残した執念に囚われ、幾人もの勇者が輪廻へ沈むのを見続けるしかありませんでした……あなたの刃が、この永い悪夢を断ち切るまでは。' },
    { speaker: '勇者', sprite: 'hero', text: '……待て！ 塔全体が激しく震えている——！' },
    { speaker: '姫', sprite: 'princess', text: '始まりの勇者の枷が砕けたことで、塔の最上層にある古の鉄扉が……激しく揺れ、響き始めています。真の災厄はいまも塔の頂に眠ったまま。さあ、勇者よ——深淵で鍛え上げたその力を携えて塔頂へ戻り、最後の封印の扉をその手で開いてください！' },
  ],
};

export function getDialogueLines(key: string, lang: Language): DialogueLine[] {
  if (lang === 'en') return EN_DIALOGUES[key] ?? V112_DIALOGUES[key] ?? [];
  if (lang === 'ja') return JA_DIALOGUES[key] ?? V112_DIALOGUES[key] ?? [];
  return V112_DIALOGUES[key] ?? [];
}

/** 动态三语对话代理：按当前激活语言即时返回对应台词 */
export const DIALOGUES: Record<string, DialogueLine[]> = new Proxy(V112_DIALOGUES, {
  get(_target, prop: string) {
    if (typeof prop !== 'string') return undefined;
    if (!(prop in V112_DIALOGUES)) return undefined;
    return getDialogueLines(prop, getLanguage());
  },
});
