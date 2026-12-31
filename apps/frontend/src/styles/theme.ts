import type { ThemeConfig } from 'antd';
export const theme: ThemeConfig = {
  token: {
    fontFamily: 'Arial, sans-serif',
    colorPrimary: '#0865ff',
    fontSize: 26,
    controlHeight: 56,
    borderRadius: 9,
    colorText: '#0c0d10',
    colorTextQuaternary: '#586174',
    colorTextDisabled: '#686f7c',
    colorTextPlaceholder: '#444b5b',
    colorBorder: '#cbd3df',
    lineWidth: 1,
    lineHeight: 1.25,
    colorBgMask: 'rgba(22,29,44,.48)',
  },
  components: {
    Table: {
      headerBg: '#edf1f6',
      headerColor: '#424958',
      headerSplitColor: 'transparent',
      cellPaddingBlock: 17,
      cellPaddingInline: 29,
      borderColor: '#dde2eb',
      rowHoverBg: '#f4f8ff',
    },
    Button: { primaryShadow: 'none', defaultShadow: 'none', fontWeight: 500, paddingInline: 20 },
    DatePicker: { paddingInline: 20 },
    Select: { optionHeight: 52, optionPadding: '10px 18px' },
    Dropdown: { paddingBlock: 12 },
    Drawer: { padding: 36, paddingLG: 36 },
  },
};
