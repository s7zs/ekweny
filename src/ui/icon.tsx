/** The only place icons are imported, so the bundle holds just these. */
import type { ComponentType } from 'react';
import { useI18n } from '@/i18n';
import { C } from './theme';
import LayoutDashboard from 'lucide-react-native/icons/layout-dashboard';
import ShoppingBag from 'lucide-react-native/icons/shopping-bag';
import Shirt from 'lucide-react-native/icons/shirt';
import Tags from 'lucide-react-native/icons/tags';
import Wind from 'lucide-react-native/icons/wind';
import WashingMachine from 'lucide-react-native/icons/washing-machine';
import Waves from 'lucide-react-native/icons/waves';
import Droplets from 'lucide-react-native/icons/droplets';
import Sparkles from 'lucide-react-native/icons/sparkles';
import Footprints from 'lucide-react-native/icons/footprints';
import House from 'lucide-react-native/icons/house';
import Store from 'lucide-react-native/icons/store';
import Heart from 'lucide-react-native/icons/heart';
import User from 'lucide-react-native/icons/user';
import Bell from 'lucide-react-native/icons/bell';
import Search from 'lucide-react-native/icons/search';
import Funnel from 'lucide-react-native/icons/funnel';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import Plus from 'lucide-react-native/icons/plus';
import Minus from 'lucide-react-native/icons/minus';
import X from 'lucide-react-native/icons/x';
import Check from 'lucide-react-native/icons/check';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleX from 'lucide-react-native/icons/circle-x';
import CircleAlert from 'lucide-react-native/icons/circle-alert';
import Info from 'lucide-react-native/icons/info';
import Trash2 from 'lucide-react-native/icons/trash-2';
import Pencil from 'lucide-react-native/icons/pencil';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import Star from 'lucide-react-native/icons/star';
import Clock from 'lucide-react-native/icons/clock';
import MapPin from 'lucide-react-native/icons/map-pin';
import Phone from 'lucide-react-native/icons/phone';
import Mail from 'lucide-react-native/icons/mail';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Calendar from 'lucide-react-native/icons/calendar';
import Truck from 'lucide-react-native/icons/truck';
import Package from 'lucide-react-native/icons/package';
import PackageCheck from 'lucide-react-native/icons/package-check';
import Wallet from 'lucide-react-native/icons/wallet';
import CreditCard from 'lucide-react-native/icons/credit-card';
import Banknote from 'lucide-react-native/icons/banknote';
import Receipt from 'lucide-react-native/icons/receipt';
import ChartColumn from 'lucide-react-native/icons/chart-column';
import ChartLine from 'lucide-react-native/icons/chart-line';
import Users from 'lucide-react-native/icons/users';
import UserCog from 'lucide-react-native/icons/user-cog';
import TicketPercent from 'lucide-react-native/icons/ticket-percent';
import Boxes from 'lucide-react-native/icons/boxes';
import Settings from 'lucide-react-native/icons/settings';
import LogOut from 'lucide-react-native/icons/log-out';
import Globe from 'lucide-react-native/icons/globe';
import Menu from 'lucide-react-native/icons/menu';
import PanelLeft from 'lucide-react-native/icons/panel-left';
import Download from 'lucide-react-native/icons/download';
import Printer from 'lucide-react-native/icons/printer';
import Share2 from 'lucide-react-native/icons/share-2';
import Copy from 'lucide-react-native/icons/copy';
import Camera from 'lucide-react-native/icons/camera';
import ImagePlus from 'lucide-react-native/icons/image-plus';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Lock from 'lucide-react-native/icons/lock';
import KeyRound from 'lucide-react-native/icons/key-round';
import List from 'lucide-react-native/icons/list';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import Kanban from 'lucide-react-native/icons/kanban';
import EllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical';
import ArrowUpRight from 'lucide-react-native/icons/arrow-up-right';
import TrendingUp from 'lucide-react-native/icons/trending-up';
import TrendingDown from 'lucide-react-native/icons/trending-down';
import CircleHelp from 'lucide-react-native/icons/circle-help';
import FileText from 'lucide-react-native/icons/file-text';
import Navigation from 'lucide-react-native/icons/navigation';
import Briefcase from 'lucide-react-native/icons/briefcase';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import Ban from 'lucide-react-native/icons/ban';
import CirclePause from 'lucide-react-native/icons/circle-pause';
import Power from 'lucide-react-native/icons/power';
import Scale from 'lucide-react-native/icons/scale';
import Ruler from 'lucide-react-native/icons/ruler';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import ArrowDown from 'lucide-react-native/icons/arrow-down';
import Layers from 'lucide-react-native/icons/layers';
import Wrench from 'lucide-react-native/icons/wrench';
import Send from 'lucide-react-native/icons/send';
import HandCoins from 'lucide-react-native/icons/hand-coins';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Flag from 'lucide-react-native/icons/flag';
import Reply from 'lucide-react-native/icons/reply';
import Megaphone from 'lucide-react-native/icons/megaphone';
import Hourglass from 'lucide-react-native/icons/hourglass';
import ClipboardList from 'lucide-react-native/icons/clipboard-list';
import Bed from 'lucide-react-native/icons/bed';
import Blinds from 'lucide-react-native/icons/blinds';
import Gem from 'lucide-react-native/icons/gem';
import SquareStack from 'lucide-react-native/icons/square-stack';
import Scissors from 'lucide-react-native/icons/scissors';

const ICONS = {
  'layout-dashboard': LayoutDashboard,
  'shopping-bag': ShoppingBag,
  'shirt': Shirt,
  'tags': Tags,
  'wind': Wind,
  'washing-machine': WashingMachine,
  'waves': Waves,
  'droplets': Droplets,
  'sparkles': Sparkles,
  'footprints': Footprints,
  'house': House,
  'store': Store,
  'heart': Heart,
  'user': User,
  'bell': Bell,
  'search': Search,
  'funnel': Funnel,
  'sliders-horizontal': SlidersHorizontal,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-down': ChevronDown,
  'chevron-up': ChevronUp,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'plus': Plus,
  'minus': Minus,
  'x': X,
  'check': Check,
  'circle-check': CircleCheck,
  'circle-x': CircleX,
  'circle-alert': CircleAlert,
  'info': Info,
  'trash-2': Trash2,
  'pencil': Pencil,
  'eye': Eye,
  'eye-off': EyeOff,
  'star': Star,
  'clock': Clock,
  'map-pin': MapPin,
  'phone': Phone,
  'mail': Mail,
  'message-circle': MessageCircle,
  'calendar': Calendar,
  'truck': Truck,
  'package': Package,
  'package-check': PackageCheck,
  'wallet': Wallet,
  'credit-card': CreditCard,
  'banknote': Banknote,
  'receipt': Receipt,
  'chart-column': ChartColumn,
  'chart-line': ChartLine,
  'users': Users,
  'user-cog': UserCog,
  'ticket-percent': TicketPercent,
  'boxes': Boxes,
  'settings': Settings,
  'log-out': LogOut,
  'globe': Globe,
  'menu': Menu,
  'panel-left': PanelLeft,
  'download': Download,
  'printer': Printer,
  'share-2': Share2,
  'copy': Copy,
  'camera': Camera,
  'image-plus': ImagePlus,
  'refresh-cw': RefreshCw,
  'rotate-ccw': RotateCcw,
  'wifi-off': WifiOff,
  'shield-check': ShieldCheck,
  'lock': Lock,
  'key-round': KeyRound,
  'list': List,
  'layout-grid': LayoutGrid,
  'kanban': Kanban,
  'ellipsis-vertical': EllipsisVertical,
  'arrow-up-right': ArrowUpRight,
  'trending-up': TrendingUp,
  'trending-down': TrendingDown,
  'circle-help': CircleHelp,
  'file-text': FileText,
  'navigation': Navigation,
  'briefcase': Briefcase,
  'triangle-alert': TriangleAlert,
  'ban': Ban,
  'circle-pause': CirclePause,
  'power': Power,
  'scale': Scale,
  'ruler': Ruler,
  'arrow-up': ArrowUp,
  'arrow-down': ArrowDown,
  'layers': Layers,
  'wrench': Wrench,
  'send': Send,
  'hand-coins': HandCoins,
  'smartphone': Smartphone,
  'flag': Flag,
  'reply': Reply,
  'megaphone': Megaphone,
  'hourglass': Hourglass,
  'clipboard-list': ClipboardList,
  'bed': Bed,
  'blinds': Blinds,
  'gem': Gem,
  'square-stack': SquareStack,
  'scissors': Scissors,
};
export type IconName = keyof typeof ICONS;
export function Icon({ name, size = 20, color = C.text, fill, stroke = 2 }: { name: IconName; size?: number; color?: string; fill?: string; stroke?: number }) {
  const I = ICONS[name] as ComponentType<{ size: number; color: string; fill: string; strokeWidth: number }>;
  return <I size={size} color={color} fill={fill ?? 'none'} strokeWidth={stroke} />;
}
/** Directional icon that mirrors in RTL. */
export function Dir({ to, arrow, size, color }: { to: 'forward' | 'back'; arrow?: boolean; size?: number; color?: string }) {
  const { rtl } = useI18n();
  const right = (to === 'forward') !== rtl;
  return <Icon name={arrow ? (right ? 'arrow-right' : 'arrow-left') : right ? 'chevron-right' : 'chevron-left'} size={size} color={color} />;
}
export const SERVICE_ICON: Record<string, IconName> = {
  washing: 'washing-machine', ironing: 'wind', dry_cleaning: 'sparkles', wash_iron: 'shirt', wash_fold: 'layers', deep_cleaning: 'droplets', carpet: 'waves', curtain: 'blinds',
  blanket: 'bed', shoes: 'footprints', bags: 'shopping-bag', leather: 'briefcase', special: 'gem', stain: 'droplets', mats: 'square-stack', other: 'scissors',
};
export const svcIcon = (k: string): IconName => SERVICE_ICON[k] ?? 'scissors';
