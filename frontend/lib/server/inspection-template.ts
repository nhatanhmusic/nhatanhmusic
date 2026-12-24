import type { TemplatePoint } from '@/lib/types';

/**
 * Danh mục 32 điểm kiểm tra — một nguồn duy nhất cho form quản trị.
 *
 * Đổi ở đây thì CHỈ ảnh hưởng tới phiếu tạo mới. Phiếu đã lưu giữ nguyên nội dung
 * lúc ký, vì câu chữ trên trang sản phẩm là lời cam kết với khách tại thời điểm đó.
 */
const GROUPS: [string, [string, string][]][] = [
  [
    'Cần & mặt phím',
    [
      ['NECK_RELIEF', 'Độ cong cần, đo bằng thước thẳng'],
      ['TRUSS_ROD', 'Ty chỉnh cần xoay được cả hai chiều'],
      ['NECK_JOINT', 'Mối nối cần vào thân chắc, không hở'],
      ['NECK_TWIST', 'Cần không xoắn'],
      ['ACTION_1', 'Độ cao dây ở phím 1'],
      ['ACTION_12', 'Độ cao dây ở phím 12'],
      ['NUT_SLOT', 'Rãnh lược đúng độ sâu, không kẹt dây'],
      ['FRET_LEVEL', 'Phím đều, không có phím cao'],
      ['FRET_ENDS', 'Đầu phím không cấn tay'],
      ['FRET_WEAR', 'Mức mòn phím'],
      ['FRETBOARD', 'Mặt phím không nứt, không khô'],
    ],
  ],
  [
    'Điện & tiếng',
    [
      ['PICKUP_HEIGHT', 'Chiều cao pickup cân hai bên'],
      ['PICKUP_OUTPUT', 'Các pickup đều ra tiếng, cân nhau'],
      ['SWITCH', 'Cần gạt ăn đủ vị trí, không rẹt'],
      ['POT_VOLUME', 'Núm volume xoay êm, không rẹt'],
      ['POT_TONE', 'Núm tone ăn đủ dải'],
      ['JACK', 'Giắc cắm chắc, không đứt tiếng khi lắc'],
      ['SOLDER', 'Mối hàn trong khoang sạch và chắc'],
      ['SHIELDING', 'Khoang điện có chống nhiễu'],
      ['GROUND_HUM', 'Không ù quá mức khi rời tay khỏi dây'],
    ],
  ],
  [
    'Phần cứng',
    [
      ['TUNER_HOLD', 'Khóa dây giữ được cao độ'],
      ['TUNER_SMOOTH', 'Khóa dây xoay đều, không rơ'],
      ['STRING_TREE', 'Chốt dẫn dây bắt chắc'],
      ['BRIDGE_SEAT', 'Cầu đàn đặt chắc, đủ ốc'],
      ['SADDLE', 'Ngựa đàn không mòn lệch'],
      ['TREMOLO', 'Cần rung về đúng cao độ sau khi nhún'],
      ['SPRING_CLAW', 'Lò xo và móc lò xo cân'],
      ['HARDWARE', 'Toàn bộ ốc vít đủ và siết đúng lực'],
    ],
  ],
  [
    'Thân đàn & bàn giao',
    [
      ['BODY_CRACK', 'Thân đàn không nứt, không hở keo'],
      ['FINISH', 'Lớp sơn — ghi rõ mọi khuyết điểm'],
      ['BINDING', 'Nẹp viền không bong'],
      ['INTONATION', 'Intonation chuẩn trên cả 6 dây'],
    ],
  ],
];

export const INSPECTION_POINTS: TemplatePoint[] = GROUPS.flatMap(([groupName, points]) =>
  points.map(([code, label]) => ({ code, label, groupName })),
);
