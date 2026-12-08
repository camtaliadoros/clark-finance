import { Service } from '@/util/models';
import { ServiceTab } from './ServiceTab';
import { wpGet } from '@/lib/wordpress';

type ServiceTabsProps = {
  activePageSlug: string;
};

const fetchAllServices = async () => {
  return wpGet(`/pages?parent=249&_fields=slug,link,acf.service_card.service_title,acf.service_card.homepage_order`);
};

export const ServicesTabs = async ({ activePageSlug }: ServiceTabsProps) => {
  const services: Service[] = await fetchAllServices();

  const filteredServices = services.map((service) => {
    return {
      title: service.acf.service_card.service_title,
      order: service.acf.service_card.homepage_order,
      link: service.link,
      slug: service.slug,
    };
  });

  filteredServices.sort((a, b) => a.order - b.order);

  return (
    <div className='hidden md:flex flex-row gap-0 bg-chalk shadow-inner'>
      {filteredServices.map((service) => (
        <ServiceTab
          service={service}
          activePageSlug={activePageSlug}
          key={service.slug}
        />
      ))}
    </div>
  );
};
