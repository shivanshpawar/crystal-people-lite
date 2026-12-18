import Image from 'next/image';

const variants = {
  primary: [160, 60],
  horizontal: [182, 29],
  symbol: [34, 34],
} as const;

export function Brand({ variant }: { variant: keyof typeof variants }) {
  const [width, height] = variants[variant];
  return (
    <Image
      src={`/brand/${variant}-black.svg`}
      width={width}
      height={height}
      alt="Crystal People"
      className="h-auto"
      unoptimized
      loading="eager"
    />
  );
}

type IconName =
  | 'arrow'
  | 'arrow-light'
  | 'calendar'
  | 'check'
  | 'clock'
  | 'down'
  | 'eye'
  | 'lock'
  | 'mail'
  | 'panel'
  | 'right'
  | 'search'
  | 'sign-out'
  | 'sliders'
  | `${'overview' | 'employees' | 'reviews'}${'' | '-active'}`;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  const size = name === 'right' || name === 'down' ? 14 : 18;
  return (
    <Image
      src={`/icons/${name}.svg`}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className={className}
      unoptimized
      loading="eager"
    />
  );
}
