import React, { useMemo, useState } from 'react';
import { Calendar, Clock, Globe, Search } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { DoctorPortrait } from '../components/DoctorPortrait';

export const DoctorsPage: React.FC = () => {
  const { doctors, services, navigate } = useClinic();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');

  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return doctors.filter((doc) => {
      const matchesDept = selectedDepartment === 'all' || doc.departmentId === selectedDepartment;
      const matchesQuery =
        !q ||
        doc.name.toLowerCase().includes(q) ||
        doc.specialization.toLowerCase().includes(q) ||
        doc.departmentName.toLowerCase().includes(q) ||
        doc.qualifications.toLowerCase().includes(q) ||
        doc.languages.toLowerCase().includes(q);
      return matchesDept && matchesQuery;
    });
  }, [doctors, searchQuery, selectedDepartment]);

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-gradient-to-b from-[#F5FAFF] to-white border-b border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-[#0958D9]">Medical Directory</p>
            <h1 className="font-display text-[clamp(2rem,3.5vw,3.25rem)] font-bold tracking-tight text-slate-900 mt-2">
              Our Specialist Doctors
            </h1>
            <p className="text-base text-slate-600 leading-relaxed mt-4">
              Every physician at MediCare Premium Clinic is board-certified in their specialty. Search
              by physician name, medical department, or spoken language to schedule a consultation.
            </p>
          </div>

          <div className="mt-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="relative max-w-md w-full">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search doctors by name, specialty, or language..."
                aria-label="Search doctors"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setSelectedDepartment('all')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedDepartment === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Departments
              </button>
              {activeServices.map((svc) => (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => setSelectedDepartment(svc.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    selectedDepartment === svc.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {svc.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {filteredDoctors.length === 0 ? (
          <div className="text-center py-16 border border-slate-200 rounded-2xl bg-slate-50">
            <p className="font-display text-lg font-semibold text-slate-900">
              No doctors match your filters
            </p>
            <p className="text-sm text-slate-600 mt-1">
              Clear your search query or select All Departments to browse the full team.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedDepartment('all');
              }}
              className="mt-4 px-4 py-2 rounded-lg bg-[#1677FF] text-white text-sm font-medium hover:bg-[#0958D9]"
            >
              Show All Doctors
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {filteredDoctors.map((doc) => (
              <article
                key={doc.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12"
              >
                <div className="sm:col-span-5">
                  <DoctorPortrait
                    name={doc.name}
                    departmentName={doc.departmentName}
                    imageUrl={doc.imageUrl}
                    className="h-full min-h-[260px]"
                  />
                </div>

                <div className="sm:col-span-7 p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-display text-xl font-semibold text-slate-900">{doc.name}</h2>
                        <p className="text-sm font-medium text-[#0958D9] mt-0.5">{doc.specialization}</p>
                      </div>
                      <span className="text-sm font-semibold text-slate-900 tabular-nums shrink-0">
                        ${doc.consultationFee}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 mt-2 tabular-nums">
                      {doc.departmentName} · {doc.experienceYears} years experience
                    </p>
                    <p className="text-xs font-medium text-slate-700 mt-1">{doc.qualifications}</p>

                    <p className="text-sm text-slate-600 leading-relaxed mt-3">{doc.bio}</p>

                    <dl className="mt-4 pt-4 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-[#1677FF] shrink-0" />
                        <dt className="sr-only">Consultation Days</dt>
                        <dd>{doc.consultationDays}</dd>
                      </div>
                      <div className="flex items-center gap-2 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[#1677FF] shrink-0" />
                        <dt className="sr-only">Consultation Hours</dt>
                        <dd>{doc.consultationHours}</dd>
                      </div>
                      <div className="flex items-center gap-2">
                        <Globe className="h-3.5 w-3.5 text-[#1677FF] shrink-0" />
                        <dt className="sr-only">Languages</dt>
                        <dd>Languages: {doc.languages}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span
                      className={`text-xs font-medium ${
                        doc.available ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {doc.available ? 'Accepting Patients' : 'Currently Unavailable'}
                    </span>
                    <button
                      type="button"
                      disabled={!doc.available}
                      onClick={() =>
                        navigate('booking', { doctorId: doc.id, departmentId: doc.departmentId })
                      }
                      className="px-4 py-2 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#0958D9] disabled:opacity-50 transition-colors whitespace-nowrap"
                    >
                      Book with {doc.name.split(' ').slice(-1)[0]}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
