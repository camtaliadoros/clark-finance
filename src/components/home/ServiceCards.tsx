import { ServicePageContent } from '@/util/models';
import { Section } from '../shared/Section';
import { ServiceCard } from './ServiceCard';
import { wpGet } from '@/lib/wordpress';

type PageProps = {
  classes?: string;
};

type Service = {
  slug: string;
  link: string;
  acf: ServicePageContent;
};

async function fetchAllServices() {
  return wpGet(`/pages?parent=249&_fields=slug,link,acf.service_card.homepage_order,acf.service_card.service_title,acf.service_card.service_excerpt`);
}

export const ServiceCards = async ({ classes }: PageProps) => {
  const services: Service[] = await fetchAllServices();

  // Order services by priority
  services.sort(
    (a, b) =>
      a.acf.service_card.homepage_order - b.acf.service_card.homepage_order
  );

  return (
    <Section type='wide' classes={`${classes} `}>
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 -mt-44'>
        {services.map((service) => (
          <ServiceCard
            key={service.acf.service_card.homepage_order}
            title={service.acf.service_card.service_title}
            excerpt={service.acf.service_card.service_excerpt}
            link={service.link}
            slug={service.slug}
            order={service.acf.service_card.homepage_order}
          />
        ))}
      </div>
    </Section>
  );
};
