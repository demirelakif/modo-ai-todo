import { Dimensions } from "react-native";

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Base design ölçülerini sen Figma’dan alabilirsin, örnek olarak:
const BASE_WIDTH = 500;

// Ölçek fonksiyonu
export const scale = (size: number) => (SCREEN_WIDTH / BASE_WIDTH) * size;