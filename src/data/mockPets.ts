import { getPlace } from '@/data/places';
import type { EncounterLog, PetCard, PetDexState, PlaceId } from '@/types/pet';

export const DEMO_PHOTOS = [
  { url: '/pets/demo/demo-1.jpg', label: '草坪午后' },
  { url: '/pets/demo/demo-2.jpg', label: '石板路偶遇' },
  { url: '/pets/demo/demo-3.jpg', label: '绿门前坐着' },
  { url: '/pets/demo/demo-4.jpg', label: '穿小鞋出门' },
  { url: '/pets/demo/demo-5.jpg', label: '0.5 伸爪打招呼' },
];

export function createInitialState(now = Date.now()): PetDexState {
  const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString();
  const log = (
    id: string, userName: string, placeId: PlaceId, minutes: number,
    comment: string, type: EncounterLog['type'] = 'encounter', isCurrentUser = false,
  ): EncounterLog => ({
    id, userName, placeId, location: getPlace(placeId).name, timestamp: ago(minutes), comment, type, isCurrentUser,
    ...(type === 'sighting' ? { observedAt: ago(minutes) } : {}),
  });
  const entries: Omit<PetCard, 'id' | 'dexNumber' | 'imageUrl' | 'referenceImagePath'>[] = [
    {
      name: '0.5', species: 'cat', category: 'stray', unlocked: true, myEncounterCount: 2, adoptable: true,
      mapLocation: { placeId: 'north-garden', meaning: 'roaming-area' },
      breed: '狸白短毛猫', coatFeatures: '白脸粉鼻、头顶棕色狸花斑，左眼因车祸摘除，右眼保留一半视力，爱伸出小白爪打招呼',
      rarity: 'SSR', rarityTitle: '半瞳小勇士', personalityTags: ['爱伸爪碰碰', '温柔粘人', '正在找家'],
      skills: [{ name: '伸出小白爪', power: 99 }, { name: '半瞳锁心术', power: 96 }],
      voiceLine: '滴！我是 0.5，虽然只有半份视力，但有百分百爱你！',
      clue: { placeId: 'north-garden', spot: '北门花坛旁的石阶', appearanceHint: '白脸粉鼻、头顶狸花斑，总爱伸出小白爪碰爪打招呼', witnessCount: 6 },
      adoptionProfile: {
        neutered: '已绝育，已完成车祸外伤手术恢复与基础驱虫',
        friendliness: '非常温顺粘人，听见熟人声音会伸出小白爪碰爪打招呼',
        healthNote: '因车祸失去左眼、右眼保留约 0.5 视力，进食与如厕均可自理；适合安静安全的室内家庭。',
        rescuerName: '社区护猫小组 · 小满', rescuerWechat: 'petdex-demo-xiaoman',
        requirements: ['室内科学喂养', '严格封窗', '温柔不弃养'],
        story: '0.5 来自一段真实的流浪猫救助故事。遭遇车祸后，它失去了一只眼睛和另一只眼睛的一半视力；幸运的是，社区里的护猫小伙伴第一时间接力送医、轮流照料，帮它延续了生命。如今恢复良好的 0.5 依然爱伸出小白爪和人打招呼，正在等待一个真正属于它的温暖新家。',
        storyPhoto: '/pets/demo/demo-5.jpg',
      },
      logs: [
        {
          ...log('001-a', '3号楼邻居', 'north-garden', 90, '今天去看 0.5，它一听见声音就伸出小白爪贴过来想碰爪，特别乖。', 'encounter', true),
          photo: '/pets/demo/demo-5.jpg',
        },
        log('001-b', '护猫伙伴小满', 'north-garden', 480, '车祸那天多亏群里几位邻居接力送医才保住它的命。现在 0.5 恢复得很好，正在找一个温柔封窗的新家。'),
        log('001-c', '草坪边的小周', 'north-garden', 960, '帮忙分担了术后复查接送，因为 0.5 认识了好几位同小区护猫邻居。', 'water'),
        log('001-d', '3号楼邻居', 'north-garden', 1590, '第一次遇到 0.5，也是因为大家一起牵挂它，才真正和楼里的邻居熟络起来。', 'encounter', true),
      ],
    },
    {
      name: '大嗓门', species: 'cat', category: 'stray', unlocked: true, myEncounterCount: 1, adoptable: true, lastFedAt: ago(240),
      mapLocation: { placeId: 'green-door', meaning: 'roaming-area' },
      breed: '橘白短毛猫', coatFeatures: '宽大的倒 V 字白脸，橘色头顶，白胸，常端坐张嘴叫',
      rarity: 'R', rarityTitle: '街区广播员', personalityTags: ['话痨', '爱迎客', '饭点准时'],
      skills: [{ name: '三栋楼都听见', power: 97 }, { name: '塑料袋瞬移', power: 82 }],
      voiceLine: '滴！大嗓门来了，自带街区广播！',
      adoptionProfile: {
        neutered: '社区 TNR 已绝育（右耳剪耳标记）', friendliness: '非常亲人话痨，主动迎人贴贴',
        healthNote: '日常在绿门咖啡馆外由邻居轮流照料，食欲和精神都很好。',
        rescuerName: '5号楼阿圆', rescuerWechat: 'petdex-demo-ayuan', requirements: ['科学喂养', '封窗', '接受回访'],
      },
      logs: [
        log('002-a', '5号楼阿圆', 'green-door', 240, '留了一小份猫粮。', 'feed'),
        log('002-b', '3号楼邻居', 'green-door', 325, '给它换了清水。', 'water', true),
        log('002-c', '3号楼邻居', 'green-door', 330, '刚走到门口就听见它招呼。', 'encounter', true),
        log('002-d', '小满', 'green-door', 520, '路过绿门时帮它换了水。', 'water'),
      ],
      lastWateredAt: ago(325),
    },
    {
      name: '灰豆', species: 'dog', category: 'neighbor', unlocked: true, myEncounterCount: 1,
      mapLocation: { placeId: 'building-5', meaning: 'home-area' }, walkPlaceIds: ['green-door', 'south-lawn'],
      breed: '蓝陨石边牧', coatFeatures: '灰白大理石斑、白胸白袜，戴黄白胸背带',
      rarity: 'SR', rarityTitle: '草坪领跑员', personalityTags: ['爱散步', '耳朵灵', '出门先坐好'],
      skills: [{ name: '飞盘折返跑', power: 94 }, { name: '绿门前乖坐', power: 88 }],
      voiceLine: '滴！灰豆准备好了，一起去遛弯！',
      neighborProfile: {
        ownerName: '阿圆', building: '5号楼', sharedPetDexNumber: '#002', sharedPetName: '大嗓门',
        trustNote: '你和灰豆的主人都曾记录并照料过楼下 #002 大嗓门。',
        walkRoutine: '每晚 19:30',
      },
      logs: [log('003-a', '3号楼邻居', 'south-lawn', 310, '在草坪遇见阿圆和灰豆，它正戴着黄白胸背带遛弯。', 'encounter', true)],
    },
    {
      name: '焦糖', species: 'dog', category: 'lost', unlocked: true, myEncounterCount: 0,
      mapLocation: null,
      breed: '白底焦糖斑小狗', coatFeatures: '焦糖色垂耳、背侧有大块焦糖斑，粉棕鼻，戴棕色项圈',
      rarity: 'SR', rarityTitle: '石板路小向导', personalityTags: ['耳朵软乎乎', '爱闻草地', '见熟人会伸爪'],
      skills: [{ name: '伸爪打招呼', power: 93 }, { name: '草地嗅嗅雷达', power: 88 }],
      voiceLine: '这里是焦糖，看到我请轻轻停下。',
      lostProfile: {
        ownerName: '焦糖妈妈', lostDays: 2, lastSeenPlaceId: 'express-station', lastSeenAt: ago(1800),
        distinctiveMarks: '白底焦糖色垂耳，背侧有大斑，粉棕色鼻子，戴棕色项圈。',
        calmTips: [
          '发现它时先停下脚步，轻声说话，避免喊叫或追赶。',
          '侧身保持距离，把手留在身侧，给它留出离开的空间。',
          '远处记下位置和移动方向，等熟悉的人来接，避免伸手抓项圈。',
        ],
      },
      logs: [
        log('004-c', '草坪边的小周', 'south-lawn', 420, '跑道边看到一只戴棕项圈的小狗，没看清背上的斑。', 'sighting'),
        log('004-b', '小满', 'garage-entrance', 690, '远处看到一只焦糖色垂耳的小狗，还不确定是不是它。', 'sighting'),
        log('004-a', '焦糖妈妈', 'express-station', 1800, '焦糖最后出现在快递站，走失时戴着棕色项圈。'),
      ],
    },
    {
      name: '橘座', species: 'cat', category: 'stray', unlocked: false, myEncounterCount: 0, adoptable: true, lastFedAt: ago(25),
      mapLocation: { placeId: 'hacker-lawn', meaning: 'roaming-area' },
      breed: '全橘虎斑猫', coatFeatures: '全身橘色虎斑，额头 M 纹、环纹尾巴，无白袜',
      rarity: 'SSR', rarityTitle: '草坪守护神', personalityTags: ['爱躺平', '晒太阳达人', '领地巡逻员'],
      skills: [{ name: '翻肚皮碰瓷', power: 96 }, { name: '树荫精准占位', power: 89 }],
      voiceLine: '滴！发现橘座，必杀技是翻肚皮碰瓷！',
      clue: { placeId: 'hacker-lawn', spot: 'AI Hacker House 草坪的树荫下', appearanceHint: '全身橘虎斑，额头 M 字纹，四爪没有白袜。', witnessCount: 4 },
      adoptionProfile: {
        neutered: '已完成绝育与基础驱虫', friendliness: '超亲人，主动翻肚皮给撸',
        healthNote: '长期在草坪晒太阳，邻居投喂记录稳定，领养前建议做常规体检。',
        rescuerName: '草坪边的小周', rescuerWechat: 'petdex-demo-xiaozhou', requirements: ['科学喂养', '封窗', '不弃养'],
      },
      logs: [log('005-a', '草坪边的小周', 'hacker-lawn', 25, '刚放下一小份猫粮，它吃完去树荫趴着了。', 'feed')],
    },
    {
      name: '棉花糖', species: 'dog', category: 'neighbor', unlocked: false, myEncounterCount: 0,
      mapLocation: { placeId: 'building-5', meaning: 'home-area' }, walkPlaceIds: ['south-lawn'],
      breed: '纯白萨摩耶', coatFeatures: '雪白蓬松的被毛，卷曲的大白尾，常吐舌头笑',
      rarity: 'SR', rarityTitle: '草坪微笑大使', personalityTags: ['笑眯眯', '尾巴蓬蓬', '爱绕草坪跑'],
      skills: [{ name: '雪团甩尾', power: 93 }, { name: '招牌大微笑', power: 97 }],
      voiceLine: '滴！棉花糖到了，送你一个大笑脸！',
      clue: { placeId: 'south-lawn', spot: '傍晚的南门草坪跑道', appearanceHint: '雪白蓬松的大尾巴卷在背上，吐着舌头笑得很开心。', witnessCount: 3 },
      neighborProfile: {
        ownerName: '小满', building: '5号楼', sharedPetDexNumber: '#002', sharedPetName: '大嗓门',
        trustNote: '你和棉花糖的主人都曾在绿门咖啡馆外照料过 #002 大嗓门。',
        walkRoutine: '傍晚 18:30',
      },
      logs: [],
    },
    {
      name: '奥利奥', species: 'cat', category: 'stray', unlocked: false, myEncounterCount: 0, adoptable: true,
      mapLocation: { placeId: 'express-station', meaning: 'roaming-area' },
      breed: '黑白奶牛猫', coatFeatures: '黑帽、白鼻梁、白爪子',
      rarity: 'R', rarityTitle: '绿篱哨兵', personalityTags: ['机灵', '爱绕路', '轻手轻脚'],
      skills: [{ name: '白手套潜行', power: 87 }, { name: '叶幕后观察', power: 76 }],
      voiceLine: '滴！奥利奥戴着白手套来啦！',
      clue: { placeId: 'express-station', spot: '3号楼快递站旁的绿篱', appearanceHint: '黑帽白鼻梁，爪子像白手套。', witnessCount: 2 },
      adoptionProfile: {
        neutered: '已由社区救助群登记待绝育', friendliness: '略谨慎，拿猫条容易混熟',
        healthNote: '活泼敏捷，领养前可与救助人核对体检与驱虫记录。',
        rescuerName: '小满', rescuerWechat: 'petdex-demo-xiaoman', requirements: ['科学喂养', '封窗', '有耐心'],
      }, logs: [],
    },
    {
      name: '豆包', species: 'cat', category: 'stray', unlocked: false, myEncounterCount: 0, adoptable: true,
      mapLocation: { placeId: 'garage-entrance', meaning: 'roaming-area' },
      breed: '异瞳纯白短毛猫', coatFeatures: '右眼浅蓝、左眼琥珀，全身纯白无斑',
      rarity: 'SSR', rarityTitle: '双色小灯笼', personalityTags: ['怕生', '脚步轻', '爱找角落'],
      skills: [{ name: '双色凝视', power: 95 }, { name: '角落隐身', power: 81 }],
      voiceLine: '滴！豆包来了，眼里藏着两种颜色！',
      clue: { placeId: 'garage-entrance', spot: '地下车库入口外的花坛', appearanceHint: '全身雪白，一只眼浅蓝，一只眼琥珀色。', witnessCount: 2 },
      adoptionProfile: {
        neutered: '救助人已跟进绝育计划', friendliness: '偏慢热，熟悉后会主动蹭手',
        healthNote: '纯白猫需注意耳部与皮肤清洁，领养前建议做基础体检。',
        rescuerName: '小满', rescuerWechat: 'petdex-demo-xiaoman', requirements: ['科学喂养', '封窗', '接受回访'],
      }, logs: [],
    },
  ];

  const pets = entries.map((entry, index): PetCard => {
    const number = String(index + 1).padStart(3, '0');
    const path = `/pets/roster/${number}.jpg`;
    return { ...entry, id: number, dexNumber: `#${number}`, imageUrl: path, referenceImagePath: path };
  });
  return { version: 3, communityName: '阳光花园社区', userName: '3号楼邻居', equippedBadgeId: 'first-five', pets };
}
