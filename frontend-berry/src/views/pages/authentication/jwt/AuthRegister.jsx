import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'store';

// material-ui
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import OutlinedInput from '@mui/material/OutlinedInput';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';

// third party
import * as Yup from 'yup';
import { Formik } from 'formik';

// project imports
import AnimateButton from 'ui-component/extended/AnimateButton';
import CustomFormControl from 'ui-component/extended/Form/CustomFormControl';
import useScriptRef from 'hooks/useScriptRef';
import { strengthColor, strengthIndicator } from 'utils/password-strength';
import { openSnackbar } from 'store/slices/snackbar';
import { openApi } from 'services/api';

// assets
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';

// ===========================|| PHONE UTILS ||=========================== //

const onlyDigits = (value) => (value || '').replace(/\D/g, '');

const stripBrazilDDI = (digits) => {
  if (digits.length > 11 && digits.startsWith('55')) {
    return digits.slice(2);
  }
  return digits;
};

const formatPhoneBR = (digits) => {
  const d = digits.slice(0, 11);
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

const normalizePhoneBR = (value) => {
  let digits = stripBrazilDDI(onlyDigits(value));
  if (digits.length === 12 && digits.startsWith('55')) digits = digits.slice(2);
  if (digits.length === 13 && digits.startsWith('55')) digits = digits.slice(2);
  if (digits.length === 10 || digits.length === 11) return digits;
  return null;
};

// ===========================|| JWT - REGISTER ||=========================== //

export default function JWTRegister({ ...others }) {
  const navigate = useNavigate();
  const scriptedRef = useScriptRef();
  const dispatch = useDispatch();

  const [showPassword, setShowPassword] = useState(false);
  const [strength, setStrength] = useState(0);
  const [level, setLevel] = useState();
  const [plans, setPlans] = useState([]);
  const [allowSignup, setAllowSignup] = useState(true);

  const handleClickShowPassword = () => setShowPassword(!showPassword);
  const handleMouseDownPassword = (event) => event.preventDefault();

  const changePassword = (value) => {
    const temp = strengthIndicator(value);
    setStrength(temp);
    setLevel(strengthColor(temp));
  };

  // Fetch plans
  useEffect(() => {
    openApi
      .get('/plans/list?listPublic=false')
      .then(({ data }) => setPlans(data || []))
      .catch(() => setPlans([]));
  }, []);

  // Check if signup is allowed
  useEffect(() => {
    openApi
      .get('/public-settings/userCreation')
      .then(({ data }) => setAllowSignup(data === 'enabled'))
      .catch(() => setAllowSignup(false));
  }, []);

  if (!allowSignup) {
    return (
      <Box sx={{ textAlign: 'center', py: 3 }}>
        <Typography variant="h6" color="error">
          Cadastro desabilitado
        </Typography>
      </Box>
    );
  }

  return (
    <>
      <Stack sx={{ mb: 2, alignItems: 'center' }}>
        <Typography variant="subtitle1">Preencha os dados para criar sua conta</Typography>
      </Stack>

      <Formik
        initialValues={{
          companyName: '',
          name: '',
          email: '',
          password: '',
          phone: '',
          planId: '',
          submit: null
        }}
        validationSchema={Yup.object().shape({
          companyName: Yup.string().trim().required('Nome da empresa é obrigatório').min(2, 'Mínimo 2 caracteres').max(100, 'Máximo 100 caracteres'),
          name: Yup.string().trim().required('Nome completo é obrigatório').min(2, 'Mínimo 2 caracteres').max(100, 'Máximo 100 caracteres'),
          email: Yup.string().email('E-mail inválido').max(255).required('E-mail é obrigatório'),
          password: Yup.string().required('Senha é obrigatória').max(20, 'Máximo 20 caracteres'),
          phone: Yup.string().required('Telefone é obrigatório').test('valid-phone', 'Telefone inválido. Use DDD + número (10 ou 11 dígitos)', (value) => {
            return normalizePhoneBR(value) !== null;
          }),
          planId: Yup.string().required('Selecione um plano')
        })}
        onSubmit={async (values, { setErrors, setStatus, setSubmitting }) => {
          try {
            const normalizedPhone = normalizePhoneBR(values.phone);
            if (!normalizedPhone) {
              setErrors({ submit: 'Telefone inválido. Digite DDD + número (10 ou 11 dígitos).' });
              setSubmitting(false);
              return;
            }

            const payload = {
              companyName: values.companyName.trim(),
              name: values.name.trim(),
              email: values.email.trim(),
              password: values.password,
              phone: normalizedPhone,
              planId: values.planId
            };

            await openApi.post('/auth/signup', payload);

            if (scriptedRef.current) {
              setStatus({ success: true });
              setSubmitting(false);
              dispatch(
                openSnackbar({
                  open: true,
                  message: 'Conta criada com sucesso! Faça login para continuar.',
                  variant: 'alert',
                  alert: { color: 'success' },
                  close: false
                })
              );

              setTimeout(() => {
                navigate('/login', { replace: true });
              }, 1500);
            }
          } catch (err) {
            console.error(err);
            if (scriptedRef.current) {
              setStatus({ success: false });
              const errorMsg = err.response?.data?.error || 'Erro ao criar conta. Tente novamente.';
              setErrors({ submit: errorMsg });
              setSubmitting(false);
            }
          }
        }}
      >
        {({ errors, handleBlur, handleChange, handleSubmit, isSubmitting, touched, values, setFieldValue }) => (
          <form noValidate onSubmit={handleSubmit} {...others}>
            <CustomFormControl fullWidth error={Boolean(touched.companyName && errors.companyName)}>
              <InputLabel htmlFor="outlined-adornment-company-register">Nome da Empresa</InputLabel>
              <OutlinedInput
                id="outlined-adornment-company-register"
                type="text"
                name="companyName"
                value={values.companyName}
                onBlur={handleBlur}
                onChange={handleChange}
                placeholder="Ex: Minha Empresa LTDA"
              />
              {touched.companyName && errors.companyName && (
                <FormHelperText error>{errors.companyName}</FormHelperText>
              )}
            </CustomFormControl>

            <CustomFormControl fullWidth error={Boolean(touched.name && errors.name)}>
              <InputLabel htmlFor="outlined-adornment-name-register">Nome Completo</InputLabel>
              <OutlinedInput
                id="outlined-adornment-name-register"
                type="text"
                name="name"
                value={values.name}
                onBlur={handleBlur}
                onChange={handleChange}
                placeholder="Seu nome completo"
              />
              {touched.name && errors.name && (
                <FormHelperText error>{errors.name}</FormHelperText>
              )}
            </CustomFormControl>

            <CustomFormControl fullWidth error={Boolean(touched.email && errors.email)}>
              <InputLabel htmlFor="outlined-adornment-email-register">E-mail</InputLabel>
              <OutlinedInput
                id="outlined-adornment-email-register"
                type="email"
                name="email"
                value={values.email}
                onBlur={handleBlur}
                onChange={handleChange}
                placeholder="seu@email.com"
              />
              {touched.email && errors.email && (
                <FormHelperText error>{errors.email}</FormHelperText>
              )}
            </CustomFormControl>

            <CustomFormControl fullWidth error={Boolean(touched.password && errors.password)}>
              <InputLabel htmlFor="outlined-adornment-password-register">Senha</InputLabel>
              <OutlinedInput
                id="outlined-adornment-password-register"
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={values.password}
                onBlur={handleBlur}
                onChange={(e) => {
                  handleChange(e);
                  changePassword(e.target.value);
                }}
                placeholder="Mínimo 6 caracteres"
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="alternar visibilidade da senha"
                      onClick={handleClickShowPassword}
                      onMouseDown={handleMouseDownPassword}
                      edge="end"
                      size="large"
                    >
                      {showPassword ? <Visibility /> : <VisibilityOff />}
                    </IconButton>
                  </InputAdornment>
                }
              />
              {touched.password && errors.password && (
                <FormHelperText error>{errors.password}</FormHelperText>
              )}
            </CustomFormControl>

            {strength !== 0 && (
              <FormControl fullWidth>
                <Box sx={{ mb: 2 }}>
                  <Stack direction="row" sx={{ gap: 2, alignItems: 'center' }}>
                    <Box sx={{ width: 85, height: 8, borderRadius: '7px', bgcolor: level?.color }} />
                    <Typography variant="subtitle1" sx={{ fontSize: '0.75rem' }}>
                      {level?.label}
                    </Typography>
                  </Stack>
                </Box>
              </FormControl>
            )}

            <CustomFormControl fullWidth error={Boolean(touched.phone && errors.phone)}>
              <InputLabel htmlFor="outlined-adornment-phone-register">Telefone (WhatsApp)</InputLabel>
              <OutlinedInput
                id="outlined-adornment-phone-register"
                type="tel"
                name="phone"
                value={values.phone}
                onBlur={handleBlur}
                onChange={(e) => {
                  let digits = onlyDigits(e.target.value);
                  digits = stripBrazilDDI(digits);
                  digits = digits.slice(0, 11);
                  const formatted = formatPhoneBR(digits);
                  setFieldValue('phone', formatted);
                }}
                placeholder="(11) 99999-9999"
              />
              {touched.phone && errors.phone && (
                <FormHelperText error>{errors.phone}</FormHelperText>
              )}
            </CustomFormControl>

            <CustomFormControl fullWidth error={Boolean(touched.planId && errors.planId)}>
              <InputLabel shrink htmlFor="outlined-adornment-plan-register">Plano</InputLabel>
              <Select
                id="outlined-adornment-plan-register"
                name="planId"
                value={values.planId}
                onBlur={handleBlur}
                onChange={handleChange}
                displayEmpty
                sx={{
                  '& .MuiSelect-select': {
                    padding: '30.5px 14px 11.5px !important'
                  }
                }}
                renderValue={(selected) => {
                  if (!selected) {
                    return <Typography sx={{ color: 'text.disabled' }}>Selecione um plano</Typography>;
                  }
                  const plan = plans.find((p) => String(p.id) === String(selected));
                  return plan ? `${plan.name} - R$ ${parseFloat(plan.value || 0).toFixed(2).replace('.', ',')}` : selected;
                }}
              >
                {plans.map((plan) => (
                  <MenuItem key={plan.id} value={plan.id}>
                    {plan.name} - R$ {parseFloat(plan.value || 0).toFixed(2).replace('.', ',')}
                  </MenuItem>
                ))}
              </Select>
              {touched.planId && errors.planId && (
                <FormHelperText error>{errors.planId}</FormHelperText>
              )}
            </CustomFormControl>

            {errors.submit && (
              <Box sx={{ mt: 3 }}>
                <FormHelperText error>{errors.submit}</FormHelperText>
              </Box>
            )}

            <Box sx={{ mt: 2 }}>
              <AnimateButton>
                <Button disableElevation disabled={isSubmitting} fullWidth size="large" type="submit" variant="contained" color="secondary">
                  Criar Conta
                </Button>
              </AnimateButton>
            </Box>
          </form>
        )}
      </Formik>
    </>
  );
}