(function (global) {
  'use strict';

  const TFR = (global.TFR = global.TFR || {});

  const STORY = {
    grasslands: {
      chapterBadge: 'CHƯƠNG 1 • THẢO NGUYÊN LIVE',
      chapterTitle: 'Cơn Bão Phiên Live Đầu Tiên',
      missionTip: 'Nhiệm vụ: Xếp mê cung kéo dài đường đi, bảo vệ Cổng Live qua 30 Wave!',
      victoryQuote: '“Phiên Live đầu tiên đã trụ vững ngoạn mục — tiến tới Ngã Tư Live thôi!”',
      slides: [
        {
          speaker: 'Trợ Lý Hoa Hồng',
          role: 'Đơn vị Tiên phong',
          side: 'ally',
          portraitCategory: 'tower',
          portraitId: 'rose',
          portraitLevel: 1,
          text: 'Báo động khẩn! Cổng Quà Tặng vừa bị lỗi tín hiệu lúc lên xu hướng. Hàng đàn Heo Hồng và Chó Corgi đang ồ ạt tràn vào chiếm khung hình Live!'
        },
        {
          speaker: 'Đội Trưởng Heo Hồng',
          role: 'Quân đoàn 10 Xu',
          side: 'enemy',
          portraitCategory: 'enemy',
          portraitId: 'piggy',
          text: 'Ủn ỉn! Hôm nay bọn ta sẽ kéo cả bầy lướt thẳng qua thảo nguyên và hốt sạch toàn bộ Tim của phòng Live này!'
        },
        {
          speaker: 'Chỉ Huy Kem Ốc Quế',
          role: 'Đơn vị Khống chế',
          side: 'ally',
          portraitCategory: 'tower',
          portraitId: 'icecream',
          portraitLevel: 1,
          text: 'Bình tĩnh! Đây là sân cỏ mở — hãy đặt trụ thật khéo để ép chúng đi vòng vèo qua mê cung, rồi nâng cấp lên Bó Hoa Hồng và Gấu Hoa Hồng!'
        }
      ]
    },
    crossroads: {
      chapterBadge: 'CHƯƠNG 2 • SA MẠC NGÃ TƯ',
      chapterTitle: 'Giao Lộ Bão Drama',
      missionTip: 'Nhiệm vụ: Kiểm soát ngã tư trung tâm và dựng phòng không chặn UFO & Cá Voi!',
      victoryQuote: '“Cả hai hướng tiến công đều bị bẻ gãy — Sân Khấu PK đang chờ phía trước!”',
      slides: [
        {
          speaker: 'Pháo Thủ Pháo Hoa',
          role: 'Phòng không Hạng nặng',
          side: 'ally',
          portraitCategory: 'tower',
          portraitId: 'fireworks',
          portraitLevel: 2,
          text: 'Kênh vừa viral toàn quốc, lượng quà tràn vào từ cả hai hướng Ngang và Dọc! Giao lộ sa mạc đang nóng hơn bao giờ hết!'
        },
        {
          speaker: 'Phi Công Đĩa Bay UFO',
          role: 'Không quân Xuyên Mê Cung',
          side: 'enemy',
          portraitCategory: 'enemy',
          portraitId: 'ufo',
          text: 'Mê cung dưới đất à? Tụi bay xếp tường dày mấy cũng vô ích thôi — Đĩa Bay UFO và Cá Voi Bay sẽ bay thẳng một mạch tới cổng thoát!'
        },
        {
          speaker: 'Quân Sư Liên Sao',
          role: 'Hệ thống Sét Ngân Hà',
          side: 'ally',
          portraitCategory: 'tower',
          portraitId: 'galaxy',
          portraitLevel: 2,
          text: 'Hãy giữ chặt ngã tư trung tâm để điều hướng cả hai làn, đồng thời dựng sẵn Pháo Hoa và Ngân Hà bắn hạ mọi phi đội trên không!'
        }
      ]
    },
    studio: {
      chapterBadge: 'CHƯƠNG 3 • ĐẠI CHIẾN TOP 1',
      chapterTitle: 'Đại Chiến PK Đỉnh Cao',
      missionTip: 'Nhiệm vụ: Tận dụng 2 tường PK cố định, tiến hoá trụ Cấp 3 đánh bại Sư Tử & Vũ Trụ Neon!',
      victoryQuote: '“Chúc mừng Nhà Vô Địch! Phòng Live đã giữ vững ngôi vương Top 1!”',
      slides: [
        {
          speaker: 'Siêu Vũ Trụ+',
          role: 'Pháo đài Tối thượng',
          side: 'ally',
          portraitCategory: 'tower',
          portraitId: 'galaxy',
          portraitLevel: 3,
          text: 'Chào mừng tới Đấu Trường PK Đỉnh Cao! Hai làn ánh sáng song song cùng hai bức tường PK cố định sẽ là chiến trường quyết định ngôi vương.'
        },
        {
          speaker: 'Hoàng Đế Sư Tử',
          role: 'Boss Quà Khủng 29,999 Xu',
          side: 'boss',
          portraitCategory: 'enemy',
          portraitId: 'lion',
          text: 'GÀOOO! Ta cùng Siêu Phẩm Vũ Trụ Neon 44,999 Xu sẽ nghiền nát phòng tuyến này và chiếm lấy danh hiệu Top 1 PK!'
        },
        {
          speaker: 'Đội Trưởng Gấu Hoa Hồng',
          role: 'Chỉ huy Cấp 3',
          side: 'ally',
          portraitCategory: 'tower',
          portraitId: 'rose',
          portraitLevel: 3,
          text: 'Không lùi bước! Tận dụng hai bức tường PK làm điểm tựa xếp mê cung, tiến hoá toàn bộ đội hình lên Cấp 3 và quét sạch Boss!'
        }
      ]
    },
    portal: {
      chapterBadge: 'CHƯƠNG 4 • DLC CYBER EXPANSION',
      chapterTitle: 'Mê Cung Dịch Chuyển',
      missionTip: 'Nhiệm vụ: Khai thác 2 cặp cổng dịch chuyển A/B để ép quân địch đi qua vùng hỏa lực Laser & Hố Đen!',
      victoryQuote: '“Không gian đã nằm gọn trong tầm kiểm soát — tiến thẳng tới Vực Nham Thạch!”',
      slides: [
        {
          speaker: 'Kỹ Sư Tia Quang Tử',
          role: 'Đơn vị Laser Xuyên Phá',
          side: 'ally',
          portraitCategory: 'tower',
          portraitId: 'laser',
          portraitLevel: 2,
          text: 'Hai cặp cổng lượng tử A và B vừa kích hoạt! Quân địch bước vào cổng A xanh sẽ dịch chuyển thẳng tới đầu ra A phía dưới!'
        },
        {
          speaker: 'Phi Công Đĩa Bay UFO',
          role: 'Đội Hình Không Gian',
          side: 'enemy',
          portraitCategory: 'enemy',
          portraitId: 'ufo',
          text: 'Dịch chuyển à? Liệu có đủ nhanh để chặn đội hình xuyên thẳng qua lỗ hổng không gian không đây?'
        },
        {
          speaker: 'Chỉ Huy Kỳ Dị Vũ Trụ',
          role: 'Trụ Hố Đen Cấp 3',
          side: 'ally',
          portraitCategory: 'tower',
          portraitId: 'blackhole',
          portraitLevel: 3,
          text: 'Đặt Hố Đen ngay cửa ra cổng để hút gom cả đàn quái lại, rồi quét sạch bằng một tia Laser Xuyên Phá thẳng hàng!'
        }
      ]
    },
    lava: {
      chapterBadge: 'CHƯƠNG 5 • DLC CYBER EXPANSION',
      chapterTitle: 'Lò Luyện Nham Thạch',
      missionTip: 'Nhiệm vụ: Chiếm 6 Ô Tăng Lực (+30% DMG / +15% tầm) để tối đa hóa sức mạnh mọi trụ!',
      victoryQuote: '“Chinh phục thành công Vực Nham Thạch — bạn đã làm chủ Cyber Expansion Pack!”',
      slides: [
        {
          speaker: 'Pháo Thủ Pháo Hoa',
          role: 'Đơn vị Công Thành',
          side: 'ally',
          portraitCategory: 'tower',
          portraitId: 'fireworks',
          portraitLevel: 3,
          text: 'Lòng núi lửa đang sục sôi! Giữa bãi đá bazan có 6 Ô Tăng Lực cổ đại giúp tăng ngay 30% sát thương và 15% tầm bắn!'
        },
        {
          speaker: 'Hoàng Đế Sư Tử',
          role: 'Boss Cuối Nham Thạch',
          side: 'boss',
          portraitCategory: 'enemy',
          portraitId: 'lion',
          text: 'GÀOOO! Hãy xem những trụ đặt trên Ô Tăng Lực của các ngươi chịu nổi bao lâu trước cơn thịnh nộ của ta!'
        },
        {
          speaker: 'Siêu Tia Hủy Diệt',
          role: 'Laser Xuyên Cấp 3',
          side: 'ally',
          portraitCategory: 'tower',
          portraitId: 'laser',
          portraitLevel: 3,
          text: 'Ưu tiên đặt Ngân Hà, Pháo Hoa và Laser Xuyên vào đúng 6 Ô Tăng Lực vàng rực — trận chiến bắt đầu!'
        }
      ]
    },
    citadel: {
      chapterBadge: 'CHƯƠNG 6 • DLC MYTHIC ARSENAL',
      chapterTitle: 'Pháo Đài Trung Tâm',
      missionTip: 'Nhiệm vụ: Bảo vệ Lõi Live ở trung tâm từ cả 4 hướng! Đặt Trụ Sóng Âm (7) và tiến hóa Cấp 4 Huyền Thoại!',
      victoryQuote: '“Pháo Đài Tứ Trụ vẫn đứng vững trước vòng vây — sức mạnh Huyền Thoại đã thức tỉnh!”',
      slides: [
        {
          speaker: 'Nhạc Trưởng Sóng Âm',
          role: 'Trụ Hỗ Trợ Aura (Phím 7)',
          side: 'ally',
          portraitCategory: 'tower',
          portraitId: 'sonic',
          portraitLevel: 3,
          text: 'Cảnh báo tứ phía! Quái đang tấn công đồng thời từ Bắc, Nam, Đông và Tây thẳng vào Lõi Live trung tâm! Đặt ta cạnh cụm trụ chủ lực để buff tốc độ bắn và tầm!'
        },
        {
          speaker: 'Rồng Lửa Neon',
          role: 'Boss Bộ • Choáng Trụ',
          side: 'boss',
          portraitCategory: 'enemy',
          portraitId: 'firedragon',
          text: 'KHÈÈÈ! Bốn mặt đều là điểm yếu của các ngươi — ta sẽ nung chảy pháo đài này thành tro bụi!'
        },
        {
          speaker: 'Nữ Hoàng Hoa Hồng',
          role: 'Tiến Hóa Cấp 4 Huyền Thoại',
          side: 'ally',
          portraitCategory: 'tower',
          portraitId: 'rose',
          portraitLevel: 4,
          text: 'Kho vũ khí Mythic đã mở khóa! Nâng cấp trụ lên Cấp 4 Huyền Thoại kết hợp 4 Ô Tăng Lực +20% quanh lõi để bẻ gãy mọi mũi tiến công!'
        }
      ]
    },
    colosseum: {
      chapterBadge: 'CHƯƠNG 7 • DLC BOSS RUSH & LEGENDS',
      chapterTitle: 'Đấu Trường Huyền Thoại',
      missionTip: 'Nhiệm vụ: Sẵn sàng đối đầu Rồng Lửa Neon (choáng trụ) và Phượng Hoàng Băng (Giáp Băng + gọi UFO)!',
      victoryQuote: '“Huyền thoại Đấu Trường thuộc về bạn — mọi Siêu Boss đều đã gục ngã!”',
      slides: [
        {
          speaker: 'Rồng Lửa Neon',
          role: 'Boss Quà Khủng 59,999 Xu',
          side: 'boss',
          portraitCategory: 'enemy',
          portraitId: 'firedragon',
          text: 'Bước vào Đấu Trường Huyền Thoại là chấp nhận thiêu rụi! Bão Lửa của ta sẽ khóa cứng các trụ ở gần mỗi vài giây!'
        },
        {
          speaker: 'Phượng Hoàng Băng',
          role: 'Mega Boss Bay 79,999 Xu',
          side: 'boss',
          portraitCategory: 'enemy',
          portraitId: 'icephoenix',
          text: 'Và khi ta vỗ cánh, Giáp Băng vĩnh cửu cùng phi đội Đĩa Bay UFO sẽ tràn ngập bầu trời! Ngươi chống nổi bao nhiêu Wave?'
        },
        {
          speaker: 'Nhạc Trưởng Cộng Hưởng',
          role: 'Sóng Âm Cấp 4 Huyền Thoại',
          side: 'ally',
          portraitCategory: 'tower',
          portraitId: 'sonic',
          portraitLevel: 4,
          text: 'Tập trung hỏa lực vào 3 Bệ Vô Địch +25%, dàn trải trụ để không bị choáng cùng lúc — hạ gục toàn bộ Tứ Đại Boss nào!'
        }
      ]
    }
  };

  TFR.STORY = STORY;
})(typeof window !== 'undefined' ? window : globalThis);
