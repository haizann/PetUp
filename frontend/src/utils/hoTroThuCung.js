export const NHOM_TUOI_OPTIONS = [
  { value: 'BE_CON', label: 'Bé con' },
  { value: 'TRUONG_THANH', label: 'Trưởng thành' },
  { value: 'LON_TUOI', label: 'Lớn tuổi' },
];

export const NGUON_TIEP_NHAN_MAC_DINH = 'TRUNG_TAM_CUU_TRO';
export const NGUON_TIEP_NHAN_LABEL = 'Trung tâm cứu trợ';

export const formatNguonTiepNhan = () => NGUON_TIEP_NHAN_LABEL;

export const formatNhomTuoi = (nhomTuoi) => {
  switch (nhomTuoi) {
    case 'BE_CON':
      return 'Bé con';
    case 'TRUONG_THANH':
      return 'Trưởng thành';
    case 'LON_TUOI':
      return 'Lớn tuổi';
    default:
      return 'Chưa xác định';
  }
};


