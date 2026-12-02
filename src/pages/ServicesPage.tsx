import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { ServiceIcon } from '../components/ServiceIcon';

export const ServicesPage: React.FC = () => {
  const { services, doctors, navigate } = useClinic();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(activeServices.map((s) => s.category)));
    return ['All', ...unique];
  }, [activeServices]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeServices.filter((s) => {
      const matchesCat = selectedCategory === 'All' || s.category === selectedCategory;
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.shortDescription.toLowerCase().includes(q) ||
        s.fullDescription.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [activeServices, searchQuery, selectedCategory]);

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-gradient-to-b from-[#F5FAFF] to-white border-b border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-[#0958D9]">Multi-Specialty Care</p>
            <h1 className="font-display text-[clamp(2rem,3.5vw,3.25rem)] font-bold tracking-tight text-slate-900 mt-2">
              Medical Services & Departments
            </h1>
            <p className="text-base text-slate-600 leading-relaxed mt-4">
              Browse all nine outpatient departments at MediCare Premium Clinic. Search by treatment or
              symptom area to book directly with the right specialist.
            </p>
          </div>

          <div className="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative max-w-md w-full">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search services (e.g., Cardiology, Dental, Ultrasound)..."
                aria-label="Search medical services"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {filteredServices.length === 0 ? (
          <div className="text-center py-16 border border-slate-200 rounded-2xl bg-slate-50">
            <p className="font-display text-lg font-semibold text-slate-900">No matching services found</p>
            <p className="text-sm text-slate-600 mt-1">
              Try clearing your search filter to view all medical departments.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="mt-4 px-4 py-2 rounded-lg bg-[#1677FF] text-white text-sm font-medium hover:bg-[#0958D9]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service) => {
              const deptDoctors = doctors.filter((d) => d.departmentId === service.id && d.available);
              return (
                <article
                  key={service.id}
                  className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between hover:border-[#1677FF]/40 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-4">
                      <div className="h-11 w-11 rounded-xl bg-[#DDF5FF] text-[#0958D9] flex items-center justify-center">
                        <ServiceIcon iconName={service.iconName} className="h-5 w-5" />
                      </div>
                      <span className="text-xs text-slate-500 font-medium">{service.category}</span>
                    </div>

                    <h2 className="font-display text-xl font-semibold text-slate-900 mt-4">
                      {service.name}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1 tabular-nums">
                      {service.durationMinutes} min visit · ${service.consultationFee} consultation
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed mt-3">
                      {service.fullDescription}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500 tabular-nums">
                      {deptDoctors.length} {deptDoctors.length === 1 ? 'specialist' : 'specialists'}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('booking', { departmentId: service.id })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#0958D9] transition-colors whitespace-nowrap"
                    >
                      Book Now
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
