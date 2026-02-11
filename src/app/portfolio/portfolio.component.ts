

import {
  Component, OnInit, OnDestroy, ChangeDetectorRef,
  Directive, ElementRef, Input, Output, EventEmitter,
  Injectable,
} from '@angular/core';
import { trigger, transition, style, animate, state } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { Subject, Subscription } from 'rxjs';

type AnimState = 'hidden' | 'visible';
const navbarSlideDown = trigger('navbarSlideDown', [
  transition(':enter', [
    style({ transform: 'translateY(-100%)', opacity: 0 }),
    animate('700ms cubic-bezier(0.4, 0, 0.2, 1)', style({ transform: 'translateY(0)', opacity: 1 })),
  ]),
]);
const slideFromRight = trigger('slideFromRight', [
  state('hidden',  style({ transform: 'translateX(80px)',  opacity: 0 })),
  state('visible', style({ transform: 'translateX(0)',     opacity: 1 })),
  transition('hidden => visible', [animate('900ms 200ms cubic-bezier(0.4, 0, 0.2, 1)')]),
]);
const slideFromLeft = trigger('slideFromLeft', [
  state('hidden',  style({ transform: 'translateX(-80px)', opacity: 0 })),
  state('visible', style({ transform: 'translateX(0)',     opacity: 1 })),
  transition('hidden => visible', [animate('900ms 100ms cubic-bezier(0.4, 0, 0.2, 1)')]),
]);
const tabFromLeft = trigger('tabFromLeft', [
  state('hidden',  style({ transform: 'translateX(-60px) scaleX(0.4)', opacity: 0, transformOrigin: 'left center' })),
  state('visible', style({ transform: 'translateX(0) scaleX(1)',       opacity: 1, transformOrigin: 'left center' })),
  transition('hidden => visible', [animate('600ms cubic-bezier(0.34, 1.56, 0.64, 1)')]),
]);
const tabFromRight = trigger('tabFromRight', [
  state('hidden',  style({ transform: 'translateX(60px) scaleX(0.4)', opacity: 0, transformOrigin: 'right center' })),
  state('visible', style({ transform: 'translateX(0) scaleX(1)',      opacity: 1, transformOrigin: 'right center' })),
  transition('hidden => visible', [animate('600ms cubic-bezier(0.34, 1.56, 0.64, 1)')]),
]);
const fadeUp = trigger('fadeUp', [
  state('hidden',  style({ transform: 'translateY(40px)', opacity: 0 })),
  state('visible', style({ transform: 'translateY(0)',    opacity: 1 })),
  transition('hidden => visible', [animate('700ms cubic-bezier(0.4, 0, 0.2, 1)')]),
]);
const cardReveal = trigger('cardReveal', [
  state('hidden',  style({ transform: 'translateY(50px)', opacity: 0 })),
  state('visible', style({ transform: 'translateY(0)',    opacity: 1 })),
  transition('hidden => visible', [animate('700ms cubic-bezier(0.4, 0, 0.2, 1)')]),
]);
const timelineItem = trigger('timelineItem', [
  state('hidden',  style({ transform: 'translateX(-40px)', opacity: 0 })),
  state('visible', style({ transform: 'translateX(0)',     opacity: 1 })),
  transition('hidden => visible', [animate('700ms cubic-bezier(0.4, 0, 0.2, 1)')]),
]);
const projectCard = trigger('projectCard', [
  state('hidden',  style({ transform: 'scale(0.92) translateY(40px)', opacity: 0 })),
  state('visible', style({ transform: 'scale(1) translateY(0)',        opacity: 1 })),
  transition('hidden => visible', [animate('600ms cubic-bezier(0.34, 1.2, 0.64, 1)')]),
]);
const contactLeft = trigger('contactLeft', [
  state('hidden',  style({ transform: 'translateX(-60px)', opacity: 0 })),
  state('visible', style({ transform: 'translateX(0)',     opacity: 1 })),
  transition('hidden => visible', [animate('800ms cubic-bezier(0.4, 0, 0.2, 1)')]),
]);
const contactRight = trigger('contactRight', [
  state('hidden',  style({ transform: 'translateX(60px)', opacity: 0 })),
  state('visible', style({ transform: 'translateX(0)',    opacity: 1 })),
  transition('hidden => visible', [animate('800ms 150ms cubic-bezier(0.4, 0, 0.2, 1)')]),
]);

@Injectable({ providedIn: 'root' })
class ScrollAnimService {
  private observer!: IntersectionObserver;
  private subjects = new Map<string, Subject<AnimState>>();
  private init(): void {
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const id = (entry.target as HTMLElement).dataset['animId'];
        if (!id) return;
        const subject = this.subjects.get(id);
        if (subject && entry.isIntersecting) {
          subject.next('visible');
          this.observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
  }
  observe(element: HTMLElement, id: string): Subject<AnimState> {
    if (!this.observer) this.init();
    const subject = new Subject<AnimState>();
    this.subjects.set(id, subject);
    element.dataset['animId'] = id;
    this.observer.observe(element);
    return subject;
  }
  unobserve(id: string, element: HTMLElement): void {
    this.observer?.unobserve(element);
    this.subjects.get(id)?.complete();
    this.subjects.delete(id);
  }
}


@Injectable({ providedIn: 'root' })
class CounterService {
  animateAll(configs: { target: number; suffix?: string }[], duration = 2200, onTick: (values: string[]) => void): void {
    const start = performance.now();
    const ease  = (t: number) => t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
    const frame = (now: number) => {
      const t      = Math.min((now - start) / duration, 1);
      const eased  = ease(t);
      const values = configs.map(c => `${Math.floor(eased * c.target)}${c.suffix ?? ''}`);
      onTick(values);
      if (t < 1) requestAnimationFrame(frame);
      else onTick(configs.map(c => `${c.target}${c.suffix ?? ''}`));
    };
    requestAnimationFrame(frame);
  }
}


let _uid = 0;
@Directive({ selector: '[appScrollAnimate]', standalone: true })
export class ScrollAnimateDirective implements OnInit, OnDestroy {
  @Input() animDelay = 0;
  @Input() animId    = `anim-${++_uid}`;
  @Output() animState = new EventEmitter<AnimState>();
  private sub!: Subscription;
  constructor(private el: ElementRef<HTMLElement>, private svc: ScrollAnimService) {}
  ngOnInit(): void {
    const subject = this.svc.observe(this.el.nativeElement, this.animId);
    this.sub = subject.subscribe((s) => {
      if (this.animDelay > 0) setTimeout(() => this.animState.emit(s), this.animDelay);
      else this.animState.emit(s);
    });
  }
  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.svc.unobserve(this.animId, this.el.nativeElement);
  }
}

const offsetFor = (pct: number) => +(226 - (226 * pct) / 100).toFixed(2);


@Component({
  selector: 'app-portfolio',
  standalone: true,
  imports: [CommonModule, ScrollAnimateDirective],
  animations: [navbarSlideDown, slideFromRight, slideFromLeft, tabFromLeft, tabFromRight, fadeUp, cardReveal, timelineItem, projectCard, contactLeft, contactRight],
  template: `

<nav @navbarSlideDown class="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[95%] max-w-7xl font-poppins">
  <div class="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl px-4 md:px-6 py-3 md:py-4 shadow-lg">
    <div class="flex items-center justify-between">

      <div class="text-lg md:text-xl font-bold text-white">
        Marieme<span class="text-blue-400">.</span>
      </div>

      <ul class="hidden lg:flex items-center gap-8 xl:gap-14 text-sm font-medium">
        <li><a href="#accueil"     class="text-white hover:text-blue-400 transition">Accueil</a></li>
        <li><a href="#apropos"     class="text-white hover:text-blue-400 transition">À propos</a></li>
        <li><a href="#formation"   class="text-white hover:text-blue-400 transition">Formation</a></li>
        <li><a href="#experiences" class="text-white hover:text-blue-400 transition">Expériences</a></li>
        <li><a href="#competences" class="text-white hover:text-blue-400 transition">Compétences</a></li>
        <li><a href="#projets"     class="text-white hover:text-blue-400 transition">Projets</a></li>
      </ul>

      <a href="#contact" class="hidden lg:block bg-blue-500 hover:bg-blue-600 text-white px-5 py-2 rounded-full text-sm font-medium transition">
        Contactez-moi
      </a>

      <button (click)="menuOpen = !menuOpen" class="lg:hidden text-white p-1.5 rounded-lg hover:bg-white/10 transition">
        <i [class]="menuOpen ? 'fas fa-times text-xl' : 'fas fa-bars text-xl'"></i>
      </button>
    </div>

    <div *ngIf="menuOpen" class="lg:hidden mt-3 pt-3 border-t border-white/10 space-y-0.5 pb-1">
      <a href="#accueil"     (click)="menuOpen=false" class="block px-3 py-2.5 text-white hover:text-blue-400 hover:bg-white/5 rounded-lg transition text-sm">Accueil</a>
      <a href="#apropos"     (click)="menuOpen=false" class="block px-3 py-2.5 text-white hover:text-blue-400 hover:bg-white/5 rounded-lg transition text-sm">À propos</a>
      <a href="#formation"   (click)="menuOpen=false" class="block px-3 py-2.5 text-white hover:text-blue-400 hover:bg-white/5 rounded-lg transition text-sm">Formation</a>
      <a href="#experiences" (click)="menuOpen=false" class="block px-3 py-2.5 text-white hover:text-blue-400 hover:bg-white/5 rounded-lg transition text-sm">Expériences</a>
      <a href="#competences" (click)="menuOpen=false" class="block px-3 py-2.5 text-white hover:text-blue-400 hover:bg-white/5 rounded-lg transition text-sm">Compétences</a>
      <a href="#projets"     (click)="menuOpen=false" class="block px-3 py-2.5 text-white hover:text-blue-400 hover:bg-white/5 rounded-lg transition text-sm">Projets</a>
      <div class="px-3 pt-2 pb-1">
        <a href="#contact" (click)="menuOpen=false" class="block text-center bg-blue-500 hover:bg-blue-600 text-white py-2.5 rounded-full text-sm font-medium transition">
          Contactez-moi
        </a>
      </div>
    </div>
  </div>
</nav>



<section id="accueil" class="min-h-screen bg-gradient-to-br from-[#061629] via-[#0b2545] to-[#020c18] text-white flex items-center pt-28 md:pt-24 pb-16 md:pb-12">
  <div class="w-full max-w-7xl mx-auto px-5 md:px-8 lg:px-10">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 lg:gap-32 items-center">


      <div [@slideFromLeft]="heroText"
           appScrollAnimate (animState)="heroText = $event"
           class="space-y-5 order-1 text-center md:text-left">
        <span class="inline-block text-xs md:text-sm tracking-widest text-blue-400 uppercase">
          Développeuse Front-End & UX-UI Designer
        </span>
        <h1 class="font-poppins text-3xl sm:text-4xl md:text-5xl xl:text-6xl font-extrabold leading-tight">
          Bonjour&nbsp;! Je suis <span class="text-blue-500">Marieme</span>.<br/>
          Je crée des interfaces<br class="hidden sm:block"/> <span class="text-blue-400">modernes &amp; élégantes</span>.
        </h1>
        <p class="font-montserrat text-gray-300 text-sm md:text-base max-w-lg mx-auto md:mx-0">
          Développeuse front-end spécialisée dans la création d'expériences web
          responsives, performantes et soignées à l'aide de technologies modernes.
        </p>
        <div class="flex justify-center md:justify-start gap-2.5 flex-wrap">
          <a href="#" class="w-9 h-9 md:w-10 md:h-10 flex items-center justify-center rounded-full border border-blue-500 hover:bg-blue-500 transition text-sm"><i class="fab fa-linkedin-in"></i></a>
          <a href="#" class="w-9 h-9 md:w-10 md:h-10 flex items-center justify-center rounded-full border border-blue-500 hover:bg-blue-500 transition text-sm"><i class="fab fa-facebook-f"></i></a>
          <a href="#" class="w-9 h-9 md:w-10 md:h-10 flex items-center justify-center rounded-full border border-blue-500 hover:bg-blue-500 transition text-sm"><i class="fab fa-instagram"></i></a>
          <a href="#" class="w-9 h-9 md:w-10 md:h-10 flex items-center justify-center rounded-full border border-blue-500 hover:bg-blue-500 transition text-sm"><i class="fab fa-github"></i></a>
          <a href="#" class="w-9 h-9 md:w-10 md:h-10 flex items-center justify-center rounded-full border border-blue-500 hover:bg-blue-500 transition text-sm"><i class="fab fa-gitlab"></i></a>
          <a href="#" class="w-9 h-9 md:w-10 md:h-10 flex items-center justify-center rounded-full border border-blue-500 hover:bg-blue-500 transition text-sm"><i class="fab fa-bitbucket"></i></a>
        </div>
      </div>

      <div [@slideFromRight]="heroImage"
           appScrollAnimate [animDelay]="200" (animState)="heroImage = $event"
           class="flex justify-center order-2">
        <img src="assets/portrait-porfolio.png" alt="Portrait de Marieme"
             class="w-52 sm:w-64 md:w-full md:max-w-xs lg:max-w-sm xl:max-w-md rounded-2xl object-cover"/>
      </div>

    </div>
  </div>
</section>



<section class="bg-gradient-to-r from-[#0a1626] via-[#0f2238] to-[#0a1626] py-10 md:py-12">
  <div class="max-w-5xl mx-auto px-5 md:px-8">
    <div appScrollAnimate (animState)="onCountersVisible($event)"
         class="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-10 text-center">
      <div *ngFor="let stat of stats; let i = index"
           [@fadeUp]="stat.state"
           appScrollAnimate [animDelay]="i * 80" (animState)="stat.state = $event">
        <h3 class="text-2xl md:text-4xl font-poppins font-extrabold text-white">{{ counterValues[i] }}</h3>
        <p class="mt-1 md:mt-2 text-xs md:text-sm font-montserrat text-gray-400 leading-snug">{{ stat.label }}</p>
      </div>
    </div>
  </div>
</section>



<section id="apropos" class="bg-[#061629] py-16 md:py-24">

  <div [@tabFromRight]="aproposTab"
       appScrollAnimate (animState)="aproposTab = $event"
       class="flex justify-end mb-8 md:mb-10">
    <div class="bg-blue-500 text-white px-8 md:px-16 py-2 rounded-l-full">
      <h2 class="font-poppins text-base md:text-2xl lg:text-3xl font-bold uppercase tracking-widest">À propos</h2>
    </div>
  </div>

  <div class="max-w-6xl mx-auto px-5 md:px-8">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
      <div [@slideFromRight]="aproposText"
           appScrollAnimate [animDelay]="150" (animState)="aproposText = $event"
           class="space-y-4 text-white order-1 md:order-2 text-center md:text-left">
        <h2 class="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-poppins font-bold leading-tight">
          Je transforme des idées en
          <span class="text-blue-500">expériences digitales impactantes</span>.
        </h2>
        <p class="text-gray-300 font-montserrat leading-relaxed text-sm md:text-base">
          Développeuse front-end et UX/UI designer, je conçois des interfaces modernes,
          intuitives et performantes. Mon objectif est simple : créer des expériences
          digitales qui allient esthétique, ergonomie et efficacité technique.
        </p>
        <p class="text-gray-400 font-montserrat leading-relaxed text-sm md:text-base">
          J'accorde une importance particulière à la structure, à la hiérarchie visuelle
          et à la fluidité des interactions. Chaque détail compte : typographie,
          contraste, animation, performance.
        </p>
        <p class="text-gray-400 font-montserrat leading-relaxed text-sm md:text-base">
          Mon approche repose sur une vision stratégique : comprendre le besoin,
          analyser l'utilisateur, puis concevoir une solution claire, élégante et durable.
          Le design n'est pas décoratif. Il est fonctionnel.
        </p>
        <div class="pt-3 flex justify-center md:justify-start">
          <a href="#" class="inline-block bg-blue-500 hover:bg-blue-600 transition px-6 py-3 rounded-xl font-poppins text-sm font-semibold">
            Télécharger mon CV
          </a>
        </div>
      </div>


      <div [@slideFromLeft]="aproposImage"
           appScrollAnimate (animState)="aproposImage = $event"
           class="flex justify-center order-2 md:order-1">
        <img src="assets/portrait-porfolio-90.png" alt="Marieme"
             class="w-52 sm:w-64 md:w-full md:max-w-xs lg:max-w-sm rounded-2xl object-cover"/>
      </div>

    </div>
  </div>
</section>



<section id="formation" class="bg-[#0b1d33] py-16 md:py-24 text-white">

  <div [@tabFromLeft]="formationTab"
       appScrollAnimate (animState)="formationTab = $event"
       class="flex justify-start mb-10 md:mb-20">
    <div class="bg-blue-500 text-white px-8 md:px-20 py-2 rounded-r-full">
      <h2 class="font-poppins text-base md:text-2xl lg:text-3xl font-bold uppercase tracking-widest">
        Formation &amp; Certifications
      </h2>
    </div>
  </div>

  <div class="max-w-6xl mx-auto px-5 md:px-8 grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16">

    <div class="space-y-6 md:space-y-10">
      <h3 [@fadeUp]="formationTitleState"
          appScrollAnimate (animState)="formationTitleState = $event"
          class="text-xl md:text-3xl font-poppins font-bold text-blue-400">Formation</h3>
      <div *ngFor="let item of formations; let i = index"
           [@cardReveal]="item.state"
           appScrollAnimate [animDelay]="i * 150" (animState)="item.state = $event"
           class="bg-[#132943] p-5 md:p-8 rounded-2xl border border-white/10 hover:border-blue-500 transition">
        <p class="font-poppins text-base md:text-xl font-semibold">{{ item.title }}</p>
        <p class="font-montserrat text-blue-400 text-sm mt-0.5">{{ item.school }}</p>
        <p class="font-montserrat text-xs text-gray-400">{{ item.year }}</p>
        <p class="font-montserrat text-gray-300 mt-3 leading-relaxed text-sm">{{ item.description }}</p>
      </div>
    </div>

    <div class="space-y-6 md:space-y-10">
      <h3 [@fadeUp]="certifTitleState"
          appScrollAnimate [animDelay]="100" (animState)="certifTitleState = $event"
          class="text-xl md:text-3xl font-poppins font-bold text-blue-400">Certifications</h3>
      <div *ngFor="let item of certifications; let i = index"
           [@cardReveal]="item.state"
           appScrollAnimate [animDelay]="i * 150 + 80" (animState)="item.state = $event"
           class="bg-[#132943] p-5 md:p-8 rounded-2xl border border-white/10 hover:border-blue-500 transition">
        <p class="font-poppins text-base md:text-xl font-semibold">{{ item.title }}</p>
        <p class="font-montserrat text-blue-400 text-sm mt-0.5">{{ item.school }}</p>
        <p class="font-montserrat text-xs text-gray-400">{{ item.year }}</p>
        <p class="font-montserrat text-gray-300 mt-3 text-sm">{{ item.description }}</p>
      </div>
    </div>

  </div>
</section>



<section id="competences" class="bg-[#061629] py-16 md:py-24 text-white overflow-hidden">

  <div [@tabFromRight]="competencesTab"
       appScrollAnimate (animState)="competencesTab = $event"
       class="flex justify-end mb-10 md:mb-20">
    <div class="bg-blue-500 px-8 md:px-20 py-2 rounded-l-full">
      <h2 class="font-poppins text-base md:text-2xl lg:text-3xl font-bold uppercase tracking-widest">Compétences</h2>
    </div>
  </div>

  <div class="max-w-6xl mx-auto px-5 md:px-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8 md:gap-10 lg:gap-16">
    <div *ngFor="let skill of skills; let i = index"
         [@fadeUp]="skill.state"
         appScrollAnimate [animDelay]="i * 80" (animState)="onSkillVisible($event, i)"
         class="relative text-center">
      <div class="relative w-28 h-28 sm:w-32 sm:h-32 md:w-36 md:h-36 lg:w-40 lg:h-40 mx-auto mb-4">
        <i [class]="skill.icon + ' text-[100px] md:text-[120px] text-white/5 absolute top-2 left-1/2 -translate-x-1/2'"></i>
        <div class="absolute bottom-1 right-1 md:bottom-2 md:right-3 w-14 h-14 md:w-18 md:h-18 lg:w-20 lg:h-20" style="width:56px;height:56px;" [style.width.px]="window_w >= 1024 ? 80 : window_w >= 768 ? 68 : 56" [style.height.px]="window_w >= 1024 ? 80 : window_w >= 768 ? 68 : 56">
          <svg class="w-full h-full -rotate-90" viewBox="0 0 80 80">
            <circle cx="40" cy="40" r="36" stroke="#1e293b" stroke-width="6" fill="none"/>
            <circle cx="40" cy="40" r="36"
                    [attr.stroke]="skill.strokeColor"
                    stroke-width="6" fill="none" stroke-linecap="round"
                    stroke-dasharray="226"
                    [style.stroke-dashoffset]="skill.state === 'visible' ? skill.offset : 226"
                    style="transition: stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1) 0.2s"/>
          </svg>
          <span [class]="'absolute inset-0 flex items-center justify-center text-xs font-semibold ' + skill.textColor">
            {{ skill.percent }}%
          </span>
        </div>
      </div>
      <h3 class="font-poppins text-sm md:text-base lg:text-lg">{{ skill.label }}</h3>
      <p class="font-montserrat text-xs md:text-sm text-gray-400 mt-1">{{ skill.desc }}</p>
    </div>
  </div>
</section>



<section id="experiences" class="bg-[#0b1d33] py-16 md:py-24 text-white">

  <div [@tabFromRight]="experiencesTab"
       appScrollAnimate (animState)="experiencesTab = $event"
       class="flex justify-end mb-10 md:mb-20">
    <div class="bg-blue-500 px-8 md:px-20 py-2 rounded-l-full">
      <h2 class="font-poppins text-base md:text-2xl lg:text-3xl font-bold uppercase tracking-widest">
        Expériences Professionnelles
      </h2>
    </div>
  </div>

  <div class="max-w-4xl mx-auto px-5 md:px-8 space-y-10 md:space-y-16">
    <div *ngFor="let exp of experiences; let i = index"
         [@timelineItem]="exp.state"
         appScrollAnimate [animDelay]="i * 150" (animState)="exp.state = $event"
         class="relative pl-7 md:pl-10 border-l border-blue-500">
      <span class="absolute -left-3 md:-left-4 top-0 w-5 h-5 md:w-8 md:h-8 bg-blue-500 rounded-full"></span>
      <p class="font-montserrat text-xs md:text-sm text-gray-400">{{ exp.period }}</p>
      <h3 class="font-poppins text-sm md:text-xl font-semibold mt-1">{{ exp.title }}</h3>
      <p class="text-blue-400 font-montserrat text-xs md:text-base mt-0.5">{{ exp.company }}</p>
      <p class="font-montserrat text-gray-300 mt-2 md:mt-4 leading-relaxed text-xs md:text-base">{{ exp.description }}</p>
      <p class="font-montserrat text-xs text-gray-400 mt-1 md:mt-3">{{ exp.stack }}</p>
    </div>
  </div>
</section>


<section id="projets" class="bg-[#061629] py-16 md:py-24 text-white">

  <div [@tabFromLeft]="projetsTab"
       appScrollAnimate (animState)="projetsTab = $event"
       class="flex justify-start mb-10 md:mb-20">
    <div class="bg-blue-500 px-8 md:px-20 py-2 rounded-r-full">
      <h2 class="font-poppins text-base md:text-2xl lg:text-3xl font-bold uppercase tracking-widest">
        Mes Derniers Projets
      </h2>
    </div>
  </div>

  <div class="max-w-7xl mx-auto px-5 md:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 md:gap-8">
    <div *ngFor="let project of projects; let i = index"
         [@projectCard]="project.state"
         appScrollAnimate [animDelay]="i * 100" (animState)="project.state = $event"
         class="bg-[#0b1d33] rounded-2xl overflow-hidden shadow-lg hover:shadow-blue-500/20 transition duration-300 group">
      <div class="relative overflow-hidden">
        <img [src]="project.img" class="w-full h-40 md:h-44 object-cover group-hover:scale-105 transition duration-500">
        <div class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
      </div>
      <div class="p-4 md:p-6">
        <h3 class="font-poppins text-sm md:text-lg font-semibold mb-2">{{ project.title }}</h3>
        <p class="font-montserrat text-xs md:text-sm text-gray-400 mb-3">{{ project.desc }}</p>
        <div class="flex flex-wrap gap-1.5">
          <span *ngFor="let tag of project.tags"
                class="text-xs bg-blue-500/20 text-blue-400 px-2.5 py-1 rounded-full">{{ tag }}</span>
        </div>
      </div>
    </div>
  </div>
</section>



<section id="contact" class="bg-[#0b1d33] py-16 md:py-24 text-white">
  <div class="max-w-6xl mx-auto px-5 md:px-8">

    <div [@fadeUp]="contactTitle"
         appScrollAnimate (animState)="contactTitle = $event"
         class="mb-10 md:mb-16 text-center md:text-left">
      <h2 class="font-poppins text-2xl md:text-3xl font-bold mb-3">Discutons de votre projet</h2>
      <p class="font-montserrat text-gray-400 leading-relaxed text-sm md:text-base max-w-2xl mx-auto md:mx-0">
        Vous avez un projet, une collaboration ou une idée à concrétiser ?
        Je suis ouverte aux opportunités et aux défis digitaux innovants.
      </p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-20 items-start">
      <form [@contactLeft]="contactForm"
            appScrollAnimate (animState)="contactForm = $event"
            class="space-y-4">
        <div class="grid grid-cols-2 gap-3">
          <input type="text" placeholder="Prénom" class="bg-transparent border border-white/20 rounded-xl px-3 py-2.5 text-sm font-montserrat focus:outline-none focus:border-blue-500 transition">
          <input type="text" placeholder="Nom"    class="bg-transparent border border-white/20 rounded-xl px-3 py-2.5 text-sm font-montserrat focus:outline-none focus:border-blue-500 transition">
        </div>
        <input type="email" placeholder="Email"  class="w-full bg-transparent border border-white/20 rounded-xl px-3 py-2.5 text-sm font-montserrat focus:outline-none focus:border-blue-500 transition">
        <input type="text"  placeholder="Objet"  class="w-full bg-transparent border border-white/20 rounded-xl px-3 py-2.5 text-sm font-montserrat focus:outline-none focus:border-blue-500 transition">
        <textarea rows="5" placeholder="Votre message..." class="w-full bg-transparent border border-white/20 rounded-xl px-3 py-2.5 text-sm font-montserrat focus:outline-none focus:border-blue-500 transition"></textarea>
        <button type="submit" class="w-full bg-blue-500 hover:bg-blue-600 transition py-3 rounded-xl font-montserrat font-semibold text-sm">
          Envoyer le message
        </button>
      </form>

      <div [@contactRight]="contactCards"
           appScrollAnimate [animDelay]="150" (animState)="contactCards = $event"
           class="grid grid-cols-2 gap-4">
        <div class="bg-[#132943] p-5 md:p-8 rounded-2xl text-center transition hover:border hover:border-blue-500/40">
          <i class="fas fa-phone text-blue-400 text-xl mb-3 block"></i>
          <p class="font-montserrat text-xs text-gray-400">Téléphone</p>
          <p class="font-poppins font-semibold mt-1 text-xs md:text-sm">+221 77 916 63 50</p>
        </div>
        <div class="bg-[#132943] p-5 md:p-6 rounded-2xl text-center transition hover:border hover:border-blue-500/40">
          <i class="fas fa-envelope text-blue-400 text-xl mb-3 block"></i>
          <p class="font-montserrat text-xs text-gray-400">Email</p>
          <p class="font-poppins font-semibold mt-1 text-xs md:text-sm">marieme&#64;email.com</p>
        </div>
        <div class="bg-[#132943] p-5 md:p-6 rounded-2xl text-center transition hover:border hover:border-blue-500/40">
          <i class="fas fa-map-marker-alt text-blue-400 text-xl mb-3 block"></i>
          <p class="font-montserrat text-xs text-gray-400">Adresse</p>
          <p class="font-poppins font-semibold mt-1 text-xs md:text-sm">Rue PO-90, Dakar</p>
        </div>
        <div class="bg-[#132943] p-5 md:p-6 rounded-2xl text-center transition hover:border hover:border-blue-500/40">
          <i class="fas fa-globe text-blue-400 text-xl mb-3 block"></i>
          <p class="font-montserrat text-xs text-gray-400">Website</p>
          <p class="font-poppins font-semibold mt-1 text-xs md:text-sm">www.marieme.dev</p>
        </div>
      </div>
    </div>
  </div>
</section>



<footer [@fadeUp]="footerState"
        appScrollAnimate (animState)="footerState = $event"
        class="bg-[#061629] text-white pt-14 md:pt-20 pb-8">
  <div class="max-w-6xl mx-auto px-5 md:px-10">

    <div class="grid grid-cols-1 md:grid-cols-3 gap-10 mb-12 text-center md:text-left">

      <div class="flex flex-col items-center md:items-start">
        <div class="text-xl font-bold text-white mb-4">Marieme<span class="text-blue-400">.</span></div>
        <p class="text-gray-400 font-montserrat leading-relaxed mb-5 text-sm max-w-xs">
          Développeuse Front-End & UX/UI Designer spécialisée dans la création
          d'interfaces modernes, élégantes et performantes.
        </p>
        <div class="flex gap-2 flex-wrap justify-center md:justify-start">
          <a href="#" class="w-9 h-9 flex items-center justify-center rounded-full border border-blue-500 hover:bg-blue-500 transition text-sm"><i class="fab fa-linkedin-in"></i></a>
          <a href="#" class="w-9 h-9 flex items-center justify-center rounded-full border border-blue-500 hover:bg-blue-500 transition text-sm"><i class="fab fa-facebook-f"></i></a>
          <a href="#" class="w-9 h-9 flex items-center justify-center rounded-full border border-blue-500 hover:bg-blue-500 transition text-sm"><i class="fab fa-instagram"></i></a>
          <a href="#" class="w-9 h-9 flex items-center justify-center rounded-full border border-blue-500 hover:bg-blue-500 transition text-sm"><i class="fab fa-github"></i></a>
          <a href="#" class="w-9 h-9 flex items-center justify-center rounded-full border border-blue-500 hover:bg-blue-500 transition text-sm"><i class="fab fa-gitlab"></i></a>
          <a href="#" class="w-9 h-9 flex items-center justify-center rounded-full border border-blue-500 hover:bg-blue-500 transition text-sm"><i class="fab fa-bitbucket"></i></a>
        </div>
      </div>

      <div class="flex flex-col items-center">
        <h3 class="font-poppins text-base font-semibold mb-4">Navigation</h3>
        <ul class="flex flex-wrap justify-center gap-x-5 gap-y-2 text-gray-400 font-montserrat text-sm">
          <li><a href="#accueil"     class="hover:text-blue-400 transition">Accueil</a></li>
          <li><a href="#apropos"     class="hover:text-blue-400 transition">À propos</a></li>
          <li><a href="#formation"   class="hover:text-blue-400 transition">Formation</a></li>
          <li><a href="#experiences" class="hover:text-blue-400 transition">Expériences</a></li>
          <li><a href="#competences" class="hover:text-blue-400 transition">Compétences</a></li>
          <li><a href="#projets"     class="hover:text-blue-400 transition">Projets</a></li>
        </ul>
      </div>

      <div class="flex flex-col items-center">
        <h3 class="font-poppins text-base font-semibold mb-4">Contact</h3>
        <div class="space-y-3 text-gray-400 font-montserrat text-sm">
          <div class="flex items-center gap-3 justify-center"><i class="fas fa-phone text-blue-400"></i><span>+221 77 916 63 50</span></div>
          <div class="flex items-center gap-3 justify-center"><i class="fas fa-envelope text-blue-400"></i><span>contact&#64;email.com</span></div>
          <div class="flex items-center gap-3 justify-center"><i class="fas fa-map-marker-alt text-blue-400"></i><span>Dakar, Sénégal</span></div>
        </div>
      </div>
    </div>

    <div class="border-t border-white/10 pt-6 flex flex-col md:flex-row justify-between items-center gap-3 text-xs md:text-sm text-gray-400 font-montserrat">
      <p class="text-center">© 2026 Marieme. Tous droits réservés.</p>
      <div class="flex gap-4 md:gap-6">
        <a href="#" class="hover:text-blue-400 transition">Mentions légales</a>
        <a href="#" class="hover:text-blue-400 transition">Politique de confidentialité</a>
      </div>
    </div>
  </div>
</footer>
  `,
})
export class PortfolioComponent implements OnInit {

  menuOpen   = false;
  window_w   = typeof window !== 'undefined' ? window.innerWidth : 1024;

  heroText: AnimState  = 'hidden';
  heroImage: AnimState = 'hidden';

  aproposTab: AnimState   = 'hidden';
  aproposImage: AnimState = 'hidden';
  aproposText: AnimState  = 'hidden';

  formationTab: AnimState        = 'hidden';
  formationTitleState: AnimState = 'hidden';
  certifTitleState: AnimState    = 'hidden';

  competencesTab: AnimState = 'hidden';
  experiencesTab: AnimState = 'hidden';
  projetsTab: AnimState     = 'hidden';

  contactTitle: AnimState = 'hidden';
  contactForm: AnimState  = 'hidden';
  contactCards: AnimState = 'hidden';
  footerState: AnimState  = 'hidden';

  counterValues: string[] = ['0+', '0+', '0+', '0+'];

  stats = [
    { label: "Années d'expérience",  target: 10,  suffix: '+', state: 'hidden' as AnimState },
    { label: 'Projets réalisés',     target: 340, suffix: '+', state: 'hidden' as AnimState },
    { label: 'Clients satisfaits',   target: 120, suffix: '+', state: 'hidden' as AnimState },
    { label: 'Récompenses obtenues', target: 19,  suffix: '+', state: 'hidden' as AnimState },
  ];

  skills = [
    { icon: 'fab fa-html5',    strokeColor: '#ef4444', textColor: 'text-red-500',    label: 'HTML',       desc: 'Structure sémantique & accessibilité.',  percent: 95, offset: offsetFor(95), state: 'hidden' as AnimState },
    { icon: 'fab fa-css3-alt', strokeColor: '#60a5fa', textColor: 'text-blue-400',   label: 'CSS',        desc: 'Layout moderne & responsive design.',    percent: 94, offset: offsetFor(94), state: 'hidden' as AnimState },
    { icon: 'fab fa-js',       strokeColor: '#facc15', textColor: 'text-yellow-400', label: 'JavaScript', desc: 'Logique & interactions dynamiques.',     percent: 92, offset: offsetFor(92), state: 'hidden' as AnimState },
    { icon: 'fab fa-angular',  strokeColor: '#dc2626', textColor: 'text-red-600',    label: 'Angular',    desc: 'SPA & architecture scalable.',           percent: 90, offset: offsetFor(90), state: 'hidden' as AnimState },
    { icon: 'fab fa-react',    strokeColor: '#38bdf8', textColor: 'text-cyan-400',   label: 'React',      desc: 'Interfaces dynamiques & composants.',    percent: 91, offset: offsetFor(91), state: 'hidden' as AnimState },
    { icon: 'fab fa-node-js',  strokeColor: '#22c55e', textColor: 'text-green-500',  label: 'Node.js',    desc: 'APIs & backend léger.',                  percent: 88, offset: offsetFor(88), state: 'hidden' as AnimState },
    { icon: 'fab fa-figma',    strokeColor: '#f472b6', textColor: 'text-pink-400',   label: 'Figma',      desc: 'Prototypage & design system.',           percent: 93, offset: offsetFor(93), state: 'hidden' as AnimState },
    { icon: 'fas fa-wind',     strokeColor: '#0ea5e9', textColor: 'text-sky-400',    label: 'Tailwind',   desc: 'UI rapide & scalable.',                  percent: 96, offset: offsetFor(96), state: 'hidden' as AnimState },
  ];

  formations = [
    { title: 'Formation UX/UI Avancée',  school: 'Digital Design Academy', year: '2024',        description: 'Spécialisation en design centré utilisateur, prototypage interactif, design system et optimisation.',  state: 'hidden' as AnimState },
    { title: 'Master en Génie Logiciel', school: 'Univers Professionnel',  year: '2021 - 2023', description: 'Approfondissement en architecture logicielle, UX engineering, performance web et gestion de projets.', state: 'hidden' as AnimState },
    { title: 'Licence en Informatique',  school: 'Univers Professionnel',  year: '2018 - 2021', description: 'Bases solides en développement logiciel, bases de données et algorithmique.',                           state: 'hidden' as AnimState },
  ];

  certifications = [
    { title: 'Google UX Design',    school: 'Google',   year: '2023', description: "Certification en recherche utilisateur, wireframing, prototypage et tests d'utilisabilité.", state: 'hidden' as AnimState },
    { title: 'Front-End Developer', school: 'Meta',     year: '2022', description: 'Certification sur React, performance web, accessibilité et architecture front moderne.',      state: 'hidden' as AnimState },
    { title: 'Angular Advanced',    school: 'Udemy',    year: '2024', description: "Maîtrise avancée d'Angular, RxJS, optimisation et architecture scalable.",                    state: 'hidden' as AnimState },
    { title: 'UI Design & Motion',  school: 'Coursera', year: '2023', description: "Animation d'interfaces, micro-interactions et design émotionnel.",                            state: 'hidden' as AnimState },
  ];

  experiences = [
    { period: '2024 – Présent', title: 'Développeuse Front-End – Freelance',    company: 'Projets clients indépendants',      description: "Conception d'interfaces modernes pour PME. Design systems, optimisation des performances et amélioration UX.", stack: 'Angular • React • Tailwind • Firebase • Figma', state: 'hidden' as AnimState },
    { period: '2023 – 2024',    title: 'Développeuse UI/UX – Startup Digitale', company: 'Collaboration produit & design',    description: "Conception complète d'une plateforme web. Recherche utilisateur, wireframing, prototypage et implémentation.",    stack: 'Figma • Angular • UX Research • Design System', state: 'hidden' as AnimState },
    { period: '2022 – 2023',    title: 'Stagiaire Développeuse Web',            company: 'Entreprise de services numériques', description: 'Développement de modules front-end, intégration responsive et optimisation du code. Collaboration backend.',       stack: 'HTML • CSS • JavaScript • Bootstrap',           state: 'hidden' as AnimState },
    { period: '2023',           title: 'Projet – Application Suivi Santé IA',   company: 'Projet académique & recherche',     description: "Application intelligente de suivi du poids, de l'alimentation et de prédiction de risques de santé.",            stack: 'Angular • IA • Data Analysis • UX Design',      state: 'hidden' as AnimState },
    { period: '2022',           title: "Projet – Gestion d'Emploi du Temps",    company: 'Projet académique',                 description: 'Application web de planification intelligente des cours et ressources. Architecture modulaire et responsive.',       stack: 'Angular • Spring Boot • SQL',                   state: 'hidden' as AnimState },
  ];

  projects = [
    { title: 'Plateforme E-Commerce Moderne',     desc: 'Application complète de vente en ligne avec dashboard administrateur.', img: 'assets/commerce.jpg', tags: ['Angular', 'Node', 'MongoDB'], state: 'hidden' as AnimState },
    { title: 'Application de Gestion des Tâches', desc: 'Outil collaboratif avec notifications en temps réel.',                  img: 'assets/task.jpg',     tags: ['React', 'Firebase', 'CSS'],   state: 'hidden' as AnimState },
    { title: 'Dashboard Météo Intelligent',        desc: 'Interface analytique avec graphiques dynamiques.',                      img: 'assets/meteo.jpg',    tags: ['React', 'API', 'Chart.js'],   state: 'hidden' as AnimState },
    { title: 'Application Suivi Santé IA',         desc: "Application intelligente d'analyse de données santé.",                  img: 'assets/health.jpg',   tags: ['Angular', 'IA', 'UX'],        state: 'hidden' as AnimState },
  ];

  constructor(private counterSvc: CounterService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.counterValues = this.stats.map(s => `0${s.suffix}`);
  }

  onCountersVisible(state: AnimState): void {
    if (state !== 'visible') return;
    this.counterSvc.animateAll(
      this.stats.map(s => ({ target: s.target, suffix: s.suffix })),
      2200,
      (values) => { this.counterValues = values; this.cdr.detectChanges(); }
    );
  }

  onSkillVisible(state: AnimState, i: number): void {
    this.skills[i].state = state;
  }
}
