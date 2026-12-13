import { ButtonContentFields } from '@/util/models';
import { Button } from '../shared/Button';
import { BannerImage } from '../shared/BannerImage';

type HeroBannerContent = {
  title: string;
  subtitle: string;
  cta1: ButtonContentFields;
  cta2: ButtonContentFields;
};

export const HeroBanner = async ({
  title,
  subtitle,
  cta1,
  cta2,
}: HeroBannerContent) => {
  return (
    <>
      <div className='w-full'>
        <div
          className='relative [clip-path:inset(0)] z-0 flex flex-col justify-center px-4 md:px-12 md:px-18 lg:px-24 2xl:px-60 space-y-1'
          style={{ height: '32rem' }}
        >
          <BannerImage position='object-bottom md:object-center' />
          <h2 className='relative text-chalk font-normal'>{subtitle}</h2>
          <hr className='relative border-chalk border-t-2 w-20' />
          <h1 className='relative text-chalk font-semibold '>{title}</h1>
          <div className='relative flex flex-col w-2/3 md:flex-row pt-9 space-y-4 md:space-x-6 md:space-y-0'>
            <Button url={cta1.url} title={cta1.title} colour='chalk' />
            <Button url={cta2.url} title={cta2.title} colour='chalk' />
          </div>
        </div>
      </div>
    </>
  );
};
