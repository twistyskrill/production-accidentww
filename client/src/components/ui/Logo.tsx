interface LogoProps {
  size?: number;
  variant?: 'black' | 'white';
}

const SOURCES = {
  black: '/fork/static.tildacdn.com/tild3064-3032-4436-b064-646662323934/black_logo_variant.png',
  white: '/fork/static.tildacdn.com/tild3133-3734-4066-b233-316234326230/white_logo_variant_.png',
};

export function Logo({ size = 48, variant = 'black' }: LogoProps) {
  return (
    <span
      style={{ display: 'inline-block', width: size * 1.64, height: size }}
      aria-label="accident worldwide"
    >
      <img
        src={SOURCES[variant]}
        alt=""
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
        }}
      />
    </span>
  );
}
