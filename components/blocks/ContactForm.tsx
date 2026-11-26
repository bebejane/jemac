'use client';

import { useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslations } from 'next-intl';
import cn from 'classnames';
import s from './ContactForm.module.scss';

const problemTypes = ['support', 'securityRisk', 'complaint'] as const;

type FormValues = {
	problemType: string;
	name: string;
	email: string;
	organization: string;
	product: string;
	articleNumber: string;
	description: string;
	dateDiscovery: string;
};

type Props = {
	data: ContactFormRecord;
	className?: string;
};

export default function ContactForm({ className }: Props) {
	const t = useTranslations('ContactForm');
	const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

	const schema = z.object({
		problemType: z
			.string()
			.refine((value) => problemTypes.includes(value as (typeof problemTypes)[number]), {
				message: t('required'),
			}),
		name: z.string().trim().min(1, t('required')),
		email: z.string().trim().min(1, t('required')).email(t('invalidEmail')),
		organization: z.string().trim().min(1, t('required')),
		product: z.string().trim().min(1, t('required')),
		articleNumber: z.string().trim().min(1, t('required')),
		description: z.string().trim().min(1, t('required')),
		dateDiscovery: z.string().trim().min(1, t('required')),
	});

	const {
		register,
		handleSubmit,
		reset,
		formState: { errors },
	} = useForm<FormValues>({
		resolver: zodResolver(schema) as unknown as Resolver<FormValues>,
		defaultValues: {
			problemType: '',
			name: '',
			email: '',
			organization: '',
			product: '',
			articleNumber: '',
			description: '',
			dateDiscovery: '',
		},
	});

	const onSubmit = async (values: FormValues) => {
		setStatus('sending');
		try {
			const res = await fetch('/api/contact-form', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(values),
			});
			if (!res.ok) throw new Error('Request failed');
			reset();
			setStatus('success');
		} catch {
			setStatus('error');
		}
	};

	return (
		<form className={cn(s.form, className)} onSubmit={handleSubmit(onSubmit)} noValidate>
			<div className={cn(s.field, s.full)}>
				<label htmlFor='contact-form-problem-type'>{t('problemType')}</label>
				<select
					id='contact-form-problem-type'
					aria-required='true'
					aria-invalid={!!errors.problemType}
					className={cn({ [s.invalid]: !!errors.problemType })}
					{...register('problemType')}
				>
					<option value=''>{t('selectProblem')}</option>
					{problemTypes.map((type) => (
						<option key={type} value={type}>
							{t(type)}
						</option>
					))}
				</select>
				{errors.problemType && <span className='form-error'>{errors.problemType.message}</span>}
			</div>

			<div className={s.field}>
				<label htmlFor='contact-form-name'>{t('name')}</label>
				<input
					id='contact-form-name'
					type='text'
					autoComplete='name'
					aria-required='true'
					aria-invalid={!!errors.name}
					className={cn({ [s.invalid]: !!errors.name })}
					{...register('name')}
				/>
				{errors.name && <span className='form-error'>{errors.name.message}</span>}
			</div>

			<div className={s.field}>
				<label htmlFor='contact-form-email'>{t('email')}</label>
				<input
					id='contact-form-email'
					type='email'
					autoComplete='email'
					aria-required='true'
					aria-invalid={!!errors.email}
					className={cn({ [s.invalid]: !!errors.email })}
					{...register('email')}
				/>
				{errors.email && <span className='form-error'>{errors.email.message}</span>}
			</div>

			<div className={s.field}>
				<label htmlFor='contact-form-organization'>{t('organization')}</label>
				<input
					id='contact-form-organization'
					type='text'
					autoComplete='organization'
					aria-required='true'
					aria-invalid={!!errors.organization}
					className={cn({ [s.invalid]: !!errors.organization })}
					{...register('organization')}
				/>
				{errors.organization && <span className='form-error'>{errors.organization.message}</span>}
			</div>

			<div className={s.field}>
				<label htmlFor='contact-form-product'>{t('product')}</label>
				<input
					id='contact-form-product'
					type='text'
					aria-required='true'
					aria-invalid={!!errors.product}
					className={cn({ [s.invalid]: !!errors.product })}
					{...register('product')}
				/>
				{errors.product && <span className='form-error'>{errors.product.message}</span>}
			</div>

			<div className={s.field}>
				<label htmlFor='contact-form-article-number'>{t('articleNo')}</label>
				<input
					id='contact-form-article-number'
					type='text'
					aria-required='true'
					aria-invalid={!!errors.articleNumber}
					className={cn({ [s.invalid]: !!errors.articleNumber })}
					{...register('articleNumber')}
				/>
				{errors.articleNumber && <span className='form-error'>{errors.articleNumber.message}</span>}
			</div>

			<div className={s.field}>
				<label htmlFor='contact-form-date'>{t('dateDiscovery')}</label>
				<input
					id='contact-form-date'
					type='date'
					aria-required='true'
					aria-invalid={!!errors.dateDiscovery}
					className={cn({ [s.invalid]: !!errors.dateDiscovery })}
					{...register('dateDiscovery')}
				/>
				{errors.dateDiscovery && <span className='form-error'>{errors.dateDiscovery.message}</span>}
			</div>

			<div className={cn(s.field, s.full)}>
				<label htmlFor='contact-form-description'>{t('problemDescription')}</label>
				<textarea
					id='contact-form-description'
					rows={5}
					aria-required='true'
					aria-invalid={!!errors.description}
					className={cn({ [s.invalid]: !!errors.description })}
					{...register('description')}
				/>
				{errors.description && <span className='form-error'>{errors.description.message}</span>}
			</div>

			<div className={cn(s.actions, s.full)}>
				<button type='submit' className={s.submit} disabled={status === 'sending'}>
					{status === 'sending' ? t('sending') : t('submit')}
				</button>
				{status === 'success' && (
					<p className={s.success} role='status'>
						{t('success')}
					</p>
				)}
				{status === 'error' && (
					<p className={s.error} role='alert'>
						{t('error')}
					</p>
				)}
			</div>
		</form>
	);
}
