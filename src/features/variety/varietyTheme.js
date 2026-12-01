export const defaultVarietyTheme = {
  background: '#211b34', glow: '#625093', text: '#fff1d8', accent: '#ffc5da',
}

// Colors are sampled by eye from the official season art and darkened for text contrast.
const palette = {
  '001': ['#302218', '#9e682d', '#fff2db', '#ffd492'],
  '010': ['#162034', '#64462e', '#fff5e4', '#ffc18b'],
  '012': ['#20284b', '#5265a9', '#f6f4ff', '#c6d2ff'],
  '018': ['#101f33', '#2b6d71', '#f1fffc', '#9de8df'],
  '020': ['#17364c', '#357a9f', '#f0fbff', '#b0e2fa'],
  '021': ['#172c22', '#426b38', '#f5f8df', '#c8e795'],
  '026': ['#203251', '#436d9d', '#f3f8ff', '#b8dcff'],
  '031': ['#192e56', '#426caf', '#f3f7ff', '#c4deff'],
  '032': ['#133b3d', '#36847e', '#effff7', '#a5ebd1'],
  '036': ['#3c1b2b', '#864451', '#fff1ea', '#ffc0a2'],
  '039': ['#1a303e', '#44778c', '#f1faff', '#b4e3f5'],
  '045': ['#132439', '#2c5d77', '#f1f7fc', '#9dd5eb'],
  '049': ['#203b28', '#4b8055', '#f3fae6', '#c0edac'],
  '074': ['#252852', '#635a8e', '#fff5e0', '#ffdb90'],
  '075': ['#102940', '#346a9c', '#edfaff', '#aae2ff'],
}

export function themeForWork(id) {
  const colors = palette[id.slice(-3)]
  if (!colors) return defaultVarietyTheme
  const [background, glow, text, accent] = colors
  return { background, glow, text, accent }
}
