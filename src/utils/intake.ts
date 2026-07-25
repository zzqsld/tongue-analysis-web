import type { IntakeData } from '@/types/bailaishi';

const optionLabels: Record<string, Record<string, string>> = {
  sleepQuality: {
    good: '睡眠良好',
    normal: '睡眠一般',
    poor: '睡眠较差',
    insomnia: '失眠',
  },
  appetite: {
    normal: '食欲正常',
    good: '食欲较好',
    poor: '食欲偏差',
    no_appetite: '没有食欲',
  },
  dryMouth: {
    none: '无口干',
    occasionally: '偶尔口干',
    often: '经常口干',
    severe: '口干严重',
  },
  coldAversion: {
    none: '无畏寒',
    mild: '轻度畏寒',
    moderate: '中度畏寒',
    severe: '重度畏寒',
  },
  sweating: {
    normal: '出汗正常',
    less: '少汗',
    more: '多汗',
    night_sweat: '盗汗',
  },
  emotion: {
    calm: '情绪平和',
    anxious: '容易焦虑',
    depressed: '情绪低落',
    irritable: '容易烦躁',
  },
  stool: {
    normal: '大便正常',
    constipation: '便秘',
    diarrhea: '腹泻',
    irregular: '大便不规律',
  },
  urine: {
    normal: '小便正常',
    frequent: '小便频多',
    less: '尿少',
    nocturia: '夜尿多',
  },
};

function labelFor(field: keyof IntakeData, value?: string | number): string {
  if (value === undefined || value === null) return '未填写';
  if (field === 'gender') {
    return value === 'male' ? '男' : value === 'female' ? '女' : String(value);
  }
  if (field === 'fatigue') {
    return `疲劳程度 ${value}/5`;
  }
  return optionLabels[field]?.[String(value)] ?? String(value);
}

export function buildIntakeSummary(data: IntakeData): { highlights: string[]; fullText: string; bmi?: number } {
  const highlights: string[] = [];

  if (data.gender) highlights.push(labelFor('gender', data.gender));
  if (data.age) highlights.push(`${data.age}岁`);
  let bmi: number | undefined;
  if (data.height && data.weight) {
    bmi = Number((data.weight / Math.pow(data.height / 100, 2)).toFixed(1));
    highlights.push(`BMI ${bmi}`);
  }

  const items: string[] = [];
  if (data.sleepQuality) items.push(labelFor('sleepQuality', data.sleepQuality));
  if (data.appetite) items.push(labelFor('appetite', data.appetite));
  if (data.dryMouth) items.push(labelFor('dryMouth', data.dryMouth));
  if (data.coldAversion) items.push(labelFor('coldAversion', data.coldAversion));
  if (data.sweating) items.push(labelFor('sweating', data.sweating));
  if (data.emotion) items.push(labelFor('emotion', data.emotion));
  if (data.fatigue) items.push(labelFor('fatigue', data.fatigue));
  if (data.stool) items.push(labelFor('stool', data.stool));
  if (data.urine) items.push(labelFor('urine', data.urine));

  const fullText = [
    `患者${data.gender === 'male' ? '男' : data.gender === 'female' ? '女' : '性别未填'}，${data.age ? data.age + '岁' : '年龄未填'}，${data.height ? '身高' + data.height + 'cm' : ''}${data.weight ? '，体重' + data.weight + 'kg' : ''}${bmi ? '，BMI ' + bmi : ''}。`,
    `生活习惯与身心状态：${items.length ? items.join('，') + '。' : '未填写。'}`,
  ].join('\n');

  return { highlights, fullText, bmi };
}
