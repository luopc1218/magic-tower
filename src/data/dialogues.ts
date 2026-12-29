import { DialogueLine } from '../types/game';

/**
 * 《魔塔 HD-2D》完整剧情对话脚本
 * 严格保留 Flash 原版每一段核心对话、问答逻辑与隐藏线索，无删减，
 * 并以经典日式 JRPG 语境进行文学润色与细节补充。
 */
export const V112_DIALOGUES: Record<string, DialogueLine[]> = {
  // 0F 序章：仙子初遇（原版经典问答：醒来 -> 被小怪打晕 -> 公主在塔顶 -> 赠三把钥匙 + 寻找十字架线索）
  fairy_0f_intro: [
    { speaker: '仙子', sprite: 'fairy', text: '……喂，勇敢的战士，你终于醒过来啦？' },
    { speaker: '勇者', sprite: 'hero', text: '唔……这里是哪里？你是谁？我记得我正准备闯进魔塔救出公主……' },
    { speaker: '仙子', sprite: 'fairy', text: '我是这座高塔的守护仙子。刚才你一时大意，被塔口潜伏的魔物偷袭打晕了，是我把你背到这里藏起来的。' },
    { speaker: '勇者', sprite: 'hero', text: '可恶……谢谢你救了我！那公主现在怎么样了？' },
    { speaker: '仙子', sprite: 'fairy', text: '公主被魔王掳进了魔塔深处。但你现在受了伤，剑与盾也几乎耗尽了力量，凭现在的状态根本不是魔王的对手。' },
    { speaker: '仙子', sprite: 'fairy', text: '我先将【黄、蓝、红三把钥匙】托付给你。向上进入第 1 层后，西南角有一枚【圣光徽】，拿到它就能看穿所有魔物的强弱。' },
    { speaker: '仙子', sprite: 'fairy', text: '另外，我在塔内不慎遗失了一枚【幸运十字架】，听说被魔物藏在了第 9 层。如果你能帮我找回来，我就把精灵的祝福力量借给你，助你变得更强！' },
    { speaker: '勇者', sprite: 'hero', text: '我明白了！无论魔塔里有多少强敌，我一定会找回十字架，并亲手救出公主！' },
  ],

  // 0F 交还十字架（全属性提升 1/3）
  fairy_0f_cross: [
    { speaker: '勇者', sprite: 'hero', text: '仙子，你看！我终于在第 9 层把你的【幸运十字架】找回来了！' },
    { speaker: '仙子', sprite: 'fairy', text: '太好了！这就是我遗失的神圣十字架……真不敢相信你真的突破重重魔物把它带了回来。' },
    { speaker: '仙子', sprite: 'fairy', text: '请闭上眼睛，接受古老精灵的祝福吧——我将把你现在的生命、攻击与防御，全部提升三分之一！' },
    { speaker: '勇者', sprite: 'hero', text: '好温暖的光芒……浑身充满了力量！谢谢你，仙子，我现在就继续向塔顶进发！' },
  ],

  // 0F 仙子日常对话
  fairy_0f_repeat: [
    { speaker: '仙子', sprite: 'fairy', text: '魔塔越往上走，魔物就越凶险。千万不要盲目硬拼，善用【圣光徽】与各层的商店、贤者来规划路线哦。' },
  ],

  // 0F 交付 16F 神秘宝物 -> 仙子唤醒【冰之灵杖】并激活 22F 隐藏线（对齐原版 mt_changes -> mt_LastGame_ID = 1）
  fairy_0f_ice_wand: [
    { speaker: '勇者', sprite: 'hero', text: '仙子，我在第 16 层遇到了一位神秘老人，他把这件【神秘宝物】托付给我，让我带回来交给你。' },
    { speaker: '仙子', sprite: 'fairy', text: '这、这是……沉睡着上古寒冰之力的圣器！没想到第 16 层的贤者竟然将它交给了你！' },
    { speaker: '仙子', sprite: 'fairy', text: '请看——我将为你唤醒它真正的形态！这就是三大灵杖之一的【冰之灵杖】！' },
    { speaker: '仙子', sprite: 'fairy', text: '记住，当你击败第 21 层的冥灵魔王后，隐藏在塔顶之上的真正圣域将会为你敞开！届时请去第 22 层找我！' },
  ],

  // 4F 小偷初遇（被关进魔塔 -> 帮打开 2F 暗门 -> 提示 12F 星光神榔开 18F 通道）
  thief_4f_intro: [
    { speaker: '小偷', sprite: 'thief', text: '喂，这位勇士！你可算来了，我在这里转悠了好久，还以为要被困死在这座鬼塔里了！' },
    { speaker: '勇者', sprite: 'hero', text: '你也是被魔物抓进来的吗？现在外面的守卫我已经清理掉了，你可以趁机逃出去。' },
    { speaker: '小偷', sprite: 'thief', text: '哈哈，救命之恩我可不会忘！我最拿手的就是撬锁和开暗门——作为报答，我这就去把【第 2 层】关着神秘老人和商人的两扇暗门帮你打开！' },
    { speaker: '小偷', sprite: 'thief', text: '对了，再送你一条值钱的情报：如果你在第 12 层找到了那把传说中的【星光神榔】，一定要带回来给我。' },
    { speaker: '小偷', sprite: 'thief', text: '只要有了那把神榔，我就能帮你把【第 18 层】通往公主房间的封死暗墙彻底砸开！' },
    { speaker: '勇者', sprite: 'hero', text: '太好了！那我们一言为定，拿到星光神榔我就回来找你！' },
  ],

  // 4F 交付星光神榔（凿开 18F 暗道）
  thief_4f_hammer: [
    { speaker: '勇者', sprite: 'hero', text: '小偷兄弟，我把第 12 层的【星光神榔】带回来了！' },
    { speaker: '小偷', sprite: 'thief', text: '哇哦，还真是传说中的星光神榔！好，看我的手艺——我已经顺着密道把【第 18 层】公主房间前的石墙彻底凿穿了！' },
    { speaker: '小偷', sprite: 'thief', text: '呼……这座塔高层越来越吓人了，连我都快待不下去了。任务完成，我也该先溜一步了，勇士你好自为之，祝你凯旋！' },
  ],

  // 4F 小偷等待中
  thief_4f_wait: [
    { speaker: '小偷', sprite: 'thief', text: '第 2 层的暗门我已经替你打开啦，快回去看看那两位被关起来的老人和商人吧！找到第 12 层的【星光神榔】再回来找我！' },
  ],

  // 2F 神秘老人（赠钢剑）
  elder_2f_sword: [
    { speaker: '神秘老人', sprite: 'elder', text: '咳咳……年轻人，谢谢你救了我！我和旁边这位商人被魔王的爪牙关在这里已经很久了。' },
    { speaker: '神秘老人', sprite: 'elder', text: '我已经老了，挥不动兵器了。这把跟随我半生的【钢剑（攻击 +30）】就赠予你吧，愿它能替你斩开前方的荆棘！' },
    { speaker: '勇者', sprite: 'hero', text: '多谢老先生！这把剑沉稳锋利，我一定会善加使用！' },
  ],

  // 2F 神秘商人（赠钢盾）
  merchant_2f_shield: [
    { speaker: '神秘商人', sprite: 'merchant', text: '哎呀，真是太感谢你了，勇敢的骑士！要不是你和小偷兄弟帮忙，我这把老骨头就要交代在这里了。' },
    { speaker: '神秘商人', sprite: 'merchant', text: '这面我珍藏的【钢盾（防御 +30）】就免费送给你当谢礼吧！记住，在魔塔里，有时候防御比攻击更救命！' },
  ],

  // 16F 神秘老人（对齐原版：先赠神秘宝物 mt_changes=1，带回 0F 交仙子唤醒冰之灵杖）
  elder_16f_wand: [
    { speaker: '神秘老人', sprite: 'elder', text: '站住，年轻人……能一路过关斩将来到第 16 层，你的实力与毅力果然非同凡响。' },
    { speaker: '勇者', sprite: 'hero', text: '老先生，你怎么会独自在这里？前面就是红衣魔王的领地了！' },
    { speaker: '神秘老人', sprite: 'elder', text: '我一直在等待真正有资格继承这件圣物的人。拿着吧——这是我珍藏多年的【神秘宝物】。' },
    { speaker: '神秘老人', sprite: 'elder', text: '带着它回到第 0 层交给守护仙子，她会为你唤醒其中沉睡的灵杖之力，并为你开启通往 21 层之后的真正命运……' },
    { speaker: '勇者', sprite: 'hero', text: '神秘宝物与第 0 层的仙子……我记住了，谢谢您的托付！' },
  ],

  // 18F 公主（经典“大魔王不死我就不跟你走”反转 + 开启 19F 楼梯）
  princess_18f: [
    { speaker: '勇者', sprite: 'hero', text: '公主殿下！我终于找到你了！你没有受伤吧？快跟我离开这座魔塔！' },
    { speaker: '公主', sprite: 'princess', text: '勇士……你真的为了我一路杀到了这里！见到你平安无事，我太高兴了。' },
    { speaker: '公主', sprite: 'princess', text: '但是……现在我还不能跟你走。外面的大魔王依然盘踞在塔顶，只要他一天不死，王国就永远不得安宁！' },
    { speaker: '勇者', sprite: 'hero', text: '大魔王就在楼上吗？好，我这就去彻底了结他！' },
    { speaker: '公主', sprite: 'princess', text: '我已经启动了这间密室的机关，本层东南角出现了通往【第 19 层】的隐藏阶梯。一定要活着回来接我，勇士！' },
  ],

  // 18F 公主（已开启 19F 楼梯后再次对话）
  princess_18f_repeat: [
    { speaker: '公主', sprite: 'princess', text: '通往第 19 层的阶梯已经开启了。大魔王仍在塔顶，勇士一定要平安回来接我！' },
  ],

  // 22F 仙子（击败 26F 魔龙后再回来对话）
  fairy_22f_after_dragon: [
    { speaker: '仙子', sprite: 'fairy', text: '太古魔龙已经被你彻底击败了！现在可以回第 18 层接出公主，结束这场漫长的噩梦了。' },
  ],

  // 21F 冥灵魔王战败（未持有 16F 冰之灵杖 -> 对齐原版 mt_LastGame_ID == 0 直接触发 21F 普通结局）
  boss_21f_normal_end: [
    { speaker: '冥灵魔王', sprite: 'boss', text: '呃啊……狂妄的人类！本王竟会败在你的剑下……' },
    { speaker: '勇者', sprite: 'hero', text: '冥灵魔王已经倒下了！魔塔的危机解除了，现在终于可以救出 18 层的公主返回王都了！' },
  ],

  // 21F 冥灵魔王战败（已持有 16F 冰之灵杖 -> 对齐原版 mt_LastGame_ID == 1 开启 22F 隐藏层）
  boss_21f_defeated: [
    { speaker: '冥灵魔王', sprite: 'boss', text: '呃啊……狂妄的人类！区区凡人之躯，竟然真的突破了本王的冥界魔甲……' },
    { speaker: '勇者', sprite: 'hero', text: '一切都结束了，冥灵魔王！交出这座魔塔的控制权！' },
    { speaker: '冥灵魔王', sprite: 'boss', text: '哈哈哈哈……结束？太天真了！你以为我就是魔塔真正的主人吗？' },
    { speaker: '冥灵魔王', sprite: 'boss', text: '踏上我身后的阶梯去【第 22 层】看看吧……在深渊最底处沉睡的「血影」，才是吞噬一切的真正噩梦……' },
  ],

  // 22F 仙子（未集齐三灵杖）
  fairy_22f_need_wands: [
    { speaker: '仙子', sprite: 'fairy', text: '你真的击败了冥灵魔王！我就知道你一定能做到！' },
    { speaker: '仙子', sprite: 'fairy', text: '不过，正如魔王临终前所说，真正的危机还没有解除……在这座高塔的深渊尽头，封印着更加可怕的太古魔物【血影】。' },
    { speaker: '仙子', sprite: 'fairy', text: '想要破除深渊封印，你必须集齐三支上古灵杖：西侧 23F 藏着【炎之灵杖】，东侧 25F 藏着【心之灵杖】，而【冰之灵杖】则在第 16 层的神秘老人手中。' },
    { speaker: '仙子', sprite: 'fairy', text: '集齐三支灵杖后回来找我，我将为你打开通往最终圣域的大门！' },
  ],

  // 16F 红衣魔王战前触发（原版 119 隐形剧情格）
  boss_16f_intro: [
    { speaker: '红衣魔王', sprite: 'boss', text: '站住！能一路闯到第 16 层，你倒真有几分本事。' },
    { speaker: '勇者', sprite: 'hero', text: '你就是红衣魔王吧？快放了公主，让开去路！' },
    { speaker: '红衣魔王', sprite: 'boss', text: '哼，狂妄的人类！想见公主？先过我这一关再说吧！' },
  ],

  // 19F 冥灵魔王战前触发（原版 129 隐形剧情格）
  boss_19f_intro: [
    { speaker: '冥灵魔王', sprite: 'boss', text: '终于走到这里了啊，勇者……连红衣魔王都败在了你的剑下。' },
    { speaker: '勇者', sprite: 'hero', text: '冥灵魔王！这里就是魔塔的尽头了吗？' },
    { speaker: '冥灵魔王', sprite: 'boss', text: '哈哈哈哈，这还只是我的试探而已！接招吧，让我看看你配不配踏上第 21 层的王座！' },
  ],

  // 24F 机关铁门破封 -> 唤醒 26F 隐藏终极 Boss 魔龙
  dragon_seal_24f: [
    { speaker: '勇者', sprite: 'hero', text: '三支灵杖同时发出了耀眼的光芒……这道古老的机关铁门竟然自动开启了！' },
    { speaker: '勇者', sprite: 'hero', text: '（远处深渊传来震天动地的龙吟……最终圣域的【血影】似乎已经苏醒为太古【魔龙】！）' },
  ],

  // 22F 仙子（集齐三灵杖，开启 26F 最终血影决战）
  fairy_22f_ready: [
    { speaker: '勇者', sprite: 'hero', text: '仙子！【冰之灵杖】、【炎之灵杖】、【心之灵杖】——三支灵杖我全部集齐了！' },
    { speaker: '仙子', sprite: 'fairy', text: '不可思议……三道圣光正在共鸣！它们将彻底瓦解深渊的黑暗屏障。' },
    { speaker: '仙子', sprite: 'fairy', text: '去吧，传说中的勇者！我将传送你进入【最终圣域】，斩灭盘踞其中的「血影」，为王国带来真正的黎明！' },
  ],

  // 22F 仙子（已开启 24F 机关铁门，觉醒 26F 魔龙究极真结局）
  fairy_22f_dragon_ready: [
    { speaker: '仙子', sprite: 'fairy', text: '你竟然用三灵杖破开了 24F 的太古封印……深渊最深处的传说【魔龙】已经苏醒了！' },
    { speaker: '勇者', sprite: 'hero', text: '不管前方是血影还是魔龙，我都已经做好觉悟了！送我过去吧！' },
    { speaker: '仙子', sprite: 'fairy', text: '祝你凯旋，真正的屠龙勇者！前往【最终圣域】迎接最后的决战吧！' },
  ],

  // 普通结局：击败 26F 血影后与 18F 公主对话触发
  ending_normal_shadow: [
    { speaker: '勇者', sprite: 'hero', text: '公主殿下，我回来了。深渊血影已经彻底倒下了。' },
    { speaker: '公主', sprite: 'princess', text: '勇士……谢谢你兑现了诺言！现在，我们可以一起离开这座高塔、返回王都了。' },
  ],

  // 26F 击败深渊血影后：勇者自言自语准备回 18F 接公主撤退（不做任何地下关卡提示）
  shadow_26f_defeated: [
    { speaker: '勇者', sprite: 'hero', text: '呼……深渊血影终于倒下了。笼罩魔塔的阴霾正在散去……' },
    { speaker: '勇者', sprite: 'hero', text: '一切威胁都已扫清，现在可以回第 18 层去找公主，带她一起离开这座魔塔了。' },
  ],

  // 26F 击败太古魔龙后：终极屠龙真结局收束
  dragon_26f_defeated: [
    { speaker: '勇者', sprite: 'hero', text: '呼……终于结束了。连传说中不可战胜的太古魔龙，也倒在了我的剑下！' },
    { speaker: '勇者', sprite: 'hero', text: '历经尸窖与王之宝库的试炼，一切诅咒终于在此画上句号——黎明，真正降临了！' },
  ],

  // 真结局：击败 26F 太古魔龙后，回到 18F 与公主对话直接触发胜利
  ending_true_dragon: [
    { speaker: '勇者', sprite: 'hero', text: '公主殿下，我回来了。无论是冥灵魔王还是太古魔龙，都已经彻底倒下了。' },
    { speaker: '公主', sprite: 'princess', text: '你真的兑现了诺言……平安地回到了我身边！太好了，勇士！' },
    { speaker: '公主', sprite: 'princess', text: '走吧，让我们一起离开这座噩梦般的高塔——王都的钟声，正等待着英雄凯旋！' },
  ],

  // ===== 地下 B5F 小偷：王之宝库支线（需先去 B6F 高级怪后夺取【深渊破壁镐】） =====
  b5f_thief_need_pick: [
    { speaker: '小偷', sprite: 'thief', text: '哟，真没想到你也摸到这儿来了！看见左右这两堵厚得离谱的黑曜石封墙没？后面就是传说中的【王之宝库】！' },
    { speaker: '小偷', sprite: 'thief', text: '可惜我身上那点家伙根本凿不动这玩意……听说下面 B6F 红门后的强敌手里藏着一把【深渊破壁镐】。' },
    { speaker: '小偷', sprite: 'thief', text: '你先去 B6F 把那把破壁镐夺回来交给我，我立马替你把左右两边的宝库墙全砸开！' },
  ],

  b2f_thief_treasury: [
    { speaker: '小偷', sprite: 'thief', text: '好家伙，你真从 B6F 那群怪物手里把【深渊破壁镐】抢回来了！来来来，看我的手艺——！' },
    { speaker: '小偷', sprite: 'thief', text: '轰隆！！搞定！左右两扇【王之宝库】的封墙都给你凿穿了，里面的弑神圣剑、永恒星盾和秘宝全归你！' },
    { speaker: '小偷', sprite: 'thief', text: '拿完宝库里的东西就继续往下走吧，下面的深层阴冷得吓人，我可不陪你下去啦！' },
  ],

  b2f_thief_repeat: [
    { speaker: '小偷', sprite: 'thief', text: '左右两边的【王之宝库】封墙我都替你凿开了，里面的神装随便拿，剩下的路就靠你自己啦！' },
  ],

  // ===== B1F 勇者营地：黑暗之魂式克制残火对话 =====
  b1f_enter: [
    { speaker: '勇者', sprite: 'hero', text: '……空气中弥漫着灰烬与铁锈的气息。塔底的暗处，竟还燃着未熄的残火。' },
    { speaker: '神秘老人', sprite: 'elder', text: '……呵。又一个拒绝被虚假凯旋蒙蔽的迷途者吗。既已坠入塔底，便先在余烬旁歇息吧。' },
  ],

  b1f_elder_intro: [
    { speaker: '神秘老人', sprite: 'elder', text: '上面的塔楼是为英雄准备的舞台，而这片地底，只收容不肯闭眼的亡魂。' },
    { speaker: '神秘老人', sprite: 'elder', text: '把你从尸骸上夺来的残余经验交给我吧……只要灵魂尚未彻底空洞，力量便仍有价码。……呵呵。' },
  ],

  b1f_merchant_buy_intro: [
    { speaker: '神秘商人', sprite: 'merchant', text: '哦呀，还有活人带着金币往下走？……真稀奇，我还以为只剩我在这黑洞里数铜板呢。' },
    { speaker: '神秘商人', sprite: 'merchant', text: '地下的每一扇锁门后都藏着前人的遗物。缺钥匙尽管开口——反正死人可花不掉金币，嘿嘿嘿……' },
  ],

  b1f_merchant_sell_intro: [
    { speaker: '神秘商人', sprite: 'merchant', text: '嘘……你听见下面铁链拖地的声音了吗？那都是从前紧握着钥匙、却再也没能走上来的勇者。' },
    { speaker: '神秘商人', sprite: 'merchant', text: '若有多余的钥匙，不妨折成金币去祭坛换点活命的本钱。在这里，多一分气力，便多一分不变成游魂的指望。' },
  ],

  // ===== B4F 救出真公主：真相揭示长对话 + 引导前往塔顶封印之门 =====
  b4f_princess_rescue: [
    { speaker: '公主', sprite: 'princess', text: '……剑锋停下了。那具不知疲倦挥舞了百年的躯壳……终于得以安息了吗？' },
    { speaker: '勇者', sprite: 'hero', text: '公主殿下……你才是真正的公主。那第 18 层高台上的究竟是……？' },
    { speaker: '公主', sprite: 'princess', text: '一具用微光与幻梦编织的空壳罢了。魔塔真正的主人设下那场温柔的谎言，只为让攀登至此的勇者放下刀剑、微笑着接受虚假的凯旋。' },
    { speaker: '公主', sprite: 'princess', text: '而每一个牵起她手离开的人，灵魂都会在踏出高塔的瞬间被抽干，沦为这片地底尸窖中徘徊的傀儡。方才倒在你剑下的……正是百年前第一位踏入魔塔、却在终点动摇的「最初之勇者」。' },
    { speaker: '公主', sprite: 'princess', text: '我被他最后的执念囚禁于此，眼睁睁看着一代又一代勇者坠入轮回……直到你的剑斩断了这场漫长的梦魇。' },
    { speaker: '勇者', sprite: 'hero', text: '……等等！整座高塔都在剧烈震颤——！' },
    { speaker: '公主', sprite: 'princess', text: '最初之勇者的枷锁已经碎裂，魔塔最顶层的古老铁门……正在剧烈松动与回响。真正的灾厄仍在高塔之巅沉睡。去吧，勇者——带着历经深渊淬炼的力量，重返塔顶，亲手推开那扇最后的封印之门！' },
  ],
};
