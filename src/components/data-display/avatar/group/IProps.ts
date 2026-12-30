import type { HTMLAttributes } from "vue";
import type { AvatarSize } from "../IProps";

interface IProps extends HTMLAttributes {
  /** Tüm avatarlara uygulanır; avatarın kendi değeri önceliklidir. */
  size?: AvatarSize;
  /** En fazla kaç avatar görüneceği; kalanlar `+N` avatarında sayılır. */
  max?: number;
  config?: {
    locale?: Intl.LocalesArgument;
  };
}

export default IProps;
