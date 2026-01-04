import React, { useState, useEffect, useContext } from "react";
import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";

import { makeStyles } from "@material-ui/core/styles";
import {
  TextField,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Grid,
  Typography,
  FormControlLabel,
  Switch,
  Box,
  CircularProgress,
  Chip,
  useTheme,
} from "@material-ui/core";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import ErrorIcon from "@material-ui/icons/Error";

import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";
import StandardModal from "../ui/StandardModal";

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    overflow: "auto",
    ...theme.scrollbarStyles,
  },
  formContainer: {
    display: "flex",
    flexDirection: "column",
    padding: theme.spacing(0.5),
    overflow: "hidden",
  },
  formControl: {
    marginBottom: theme.spacing(1.5),
  },
  textField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 12,
      "& fieldset": {
        borderColor: theme.palette.divider,
      },
      "&:hover fieldset": {
        borderColor: theme.palette.primary.light,
      },
      "&.Mui-focused fieldset": {
        borderColor: theme.palette.primary.main,
      },
    },
  },
  select: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 12,
      "& fieldset": {
        borderColor: theme.palette.divider,
      },
      "&:hover fieldset": {
        borderColor: theme.palette.primary.light,
      },
      "&.Mui-focused fieldset": {
        borderColor: theme.palette.primary.main,
      },
    },
  },
}));

const ProductSchema = Yup.object().shape({
  name: Yup.string().min(2, "Muito curto!").max(200, "Muito longo!").required("Obrigatório"),
  price: Yup.number().min(0, "Preço deve ser maior ou igual a zero").required("Obrigatório"),
  description: Yup.string().max(5000, "Muito longo!"),
  image: Yup.string().url("URL inválida"),
  originalPrice: Yup.number().min(0, "Preço deve ser maior ou igual a zero"),
  type: Yup.string().oneOf(["physical", "service"], "Tipo inválido"),
});

const ProductModal = ({ open, onClose, productId, resetPagination }) => {
  const classes = useStyles();
  const theme = useTheme();
  const toast = useToast();
  const { user } = useContext(AuthContext);

  const [product, setProduct] = useState({
    name: "",
    description: "",
    image: "",
    price: 0,
    originalPrice: null,
    isAvailable: true,
    isHighlighted: false,
    isPromotion: false,
    type: "physical",
    categoryId: null,
  });

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageValid, setImageValid] = useState(null); // null, true, false
  const [imageLoading, setImageLoading] = useState(false);

  useEffect(() => {
    if (open) {
      if (productId) {
        fetchProduct();
      } else {
        setProduct({
          name: "",
          description: "",
          image: "",
          price: 0,
          originalPrice: null,
          isAvailable: true,
          isHighlighted: false,
          isPromotion: false,
          type: "physical",
          categoryId: null,
        });
        setImageValid(null);
      }
      fetchCategories();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, open]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/products/${productId}`);
      setProduct(data);
    } catch (err) {
      toastError(err, toast);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const { data } = await api.get("/product-categories/", {
        params: { isActive: true },
      });
      setCategories(data.records || []);
    } catch (err) {
      toastError(err, toast);
    }
  };

  // Validar URL da imagem em tempo real
  useEffect(() => {
    const validateImageUrl = async () => {
      const imageUrl = product.image?.trim();
      if (!imageUrl) {
        setImageValid(null);
        return;
      }

      // Validação básica de URL
      try {
        new URL(imageUrl);
        setImageLoading(true);
        setImageValid(null);

        // Tentar carregar a imagem para verificar se é válida
        const img = new Image();
        img.onload = () => {
          setImageValid(true);
          setImageLoading(false);
        };
        img.onerror = () => {
          setImageValid(false);
          setImageLoading(false);
        };
        img.src = imageUrl;
      } catch {
        setImageValid(false);
        setImageLoading(false);
      }
    };

    const timeoutId = setTimeout(validateImageUrl, 500);
    return () => clearTimeout(timeoutId);
  }, [product.image]);

  const handleSaveProduct = async (values) => {
    try {
      setIsSubmitting(true);
      if (productId) {
        await api.put(`/products/${productId}`, values);
        toast.success("Produto atualizado com sucesso");
      } else {
        await api.post("/products/", values);
        toast.success("Produto criado com sucesso");
      }
      if (resetPagination) {
        resetPagination();
      }
      onClose();
    } catch (err) {
      toastError(err, toast);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={classes.root}>
      <Formik
        key={productId || "new"}
        initialValues={product}
        enableReinitialize={true}
        validationSchema={ProductSchema}
        onSubmit={handleSaveProduct}
      >
        {({ values, errors, touched, handleChange, setFieldValue }) => (
          <StandardModal
            open={open}
            onClose={onClose}
            onConfirm={() => {
              document
                .getElementById("productModalForm")
                .dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
            }}
            title={productId ? "Editar Produto" : "Novo Produto"}
            maxWidth="sm"
            primaryButton={{
              text: productId ? "Salvar Alterações" : "Criar Produto",
              color: "primary",
              disabled: isSubmitting,
              loading: isSubmitting,
            }}
            secondaryButton={{
              text: "Cancelar",
              color: "secondary",
              disabled: isSubmitting,
            }}
          >
            <Form id="productModalForm">
              <Grid container spacing={2} className={classes.formContainer}>
                <Grid item xs={12}>
                  <FormControl fullWidth variant="outlined" className={classes.formControl}>
                    <TextField
                      label="Nome do Produto"
                      name="name"
                      value={values.name}
                      onChange={handleChange}
                      error={touched.name && Boolean(errors.name)}
                      helperText={touched.name && errors.name}
                      variant="outlined"
                      className={classes.textField}
                      required
                    />
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <FormControl fullWidth variant="outlined" className={classes.formControl}>
                    <TextField
                      label="Descrição"
                      name="description"
                      value={values.description || ""}
                      onChange={handleChange}
                      error={touched.description && Boolean(errors.description)}
                      helperText={touched.description && errors.description}
                      variant="outlined"
                      multiline
                      rows={3}
                      className={classes.textField}
                    />
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth variant="outlined" className={classes.formControl}>
                    <TextField
                      label="Preço"
                      name="price"
                      type="number"
                      value={values.price || 0}
                      onChange={handleChange}
                      error={touched.price && Boolean(errors.price)}
                      helperText={touched.price && errors.price}
                      variant="outlined"
                      className={classes.textField}
                      InputProps={{
                        inputProps: {
                          min: 0,
                          step: 0.01,
                        },
                      }}
                      required
                    />
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth variant="outlined" className={classes.formControl}>
                    <TextField
                      label="Preço Original (opcional)"
                      name="originalPrice"
                      type="number"
                      value={values.originalPrice || ""}
                      onChange={handleChange}
                      error={touched.originalPrice && Boolean(errors.originalPrice)}
                      helperText={touched.originalPrice && errors.originalPrice}
                      variant="outlined"
                      className={classes.textField}
                      InputProps={{
                        inputProps: {
                          min: 0,
                          step: 0.01,
                        },
                      }}
                    />
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <FormControl fullWidth variant="outlined" className={classes.formControl}>
                    <TextField
                      label="URL da Imagem"
                      name="image"
                      value={values.image || ""}
                      onChange={handleChange}
                      error={touched.image && Boolean(errors.image) || imageValid === false}
                      helperText={
                        touched.image && errors.image
                          ? errors.image
                          : imageValid === false
                          ? "URL inválida ou imagem não encontrada"
                          : imageValid === true
                          ? "URL válida"
                          : imageLoading
                          ? "Verificando URL..."
                          : "Cole a URL da imagem (ex: https://exemplo.com/imagem.jpg)"
                      }
                      variant="outlined"
                      className={classes.textField}
                      InputProps={{
                        endAdornment: (
                          <Box display="flex" alignItems="center" ml={1}>
                            {imageLoading && <CircularProgress size={20} />}
                            {!imageLoading && imageValid === true && (
                              <CheckCircleIcon style={{ color: "#4caf50", fontSize: 20 }} />
                            )}
                            {!imageLoading && imageValid === false && (
                              <ErrorIcon style={{ color: "#f44336", fontSize: 20 }} />
                            )}
                          </Box>
                        ),
                      }}
                    />
                  </FormControl>
                </Grid>

                {values.image && imageValid !== false && (
                  <Grid item xs={12}>
                    <Box
                      display="flex"
                      flexDirection="column"
                      alignItems="center"
                      mb={2}
                      p={2}
                      style={{
                        backgroundColor: theme.palette.background.contrast,
                        borderRadius: 8,
                        border: imageValid === true ? "2px solid #4caf50" : `2px solid ${theme.palette.divider}`,
                      }}
                    >
                      <Typography variant="caption" color="textSecondary" gutterBottom>
                        Preview da Imagem
                      </Typography>
                      <img
                        src={values.image}
                        alt="Preview"
                        style={{
                          maxWidth: "100%",
                          maxHeight: 250,
                          borderRadius: 8,
                          objectFit: "contain",
                        }}
                        onError={(e) => {
                          e.target.style.display = "none";
                          setImageValid(false);
                        }}
                        onLoad={() => {
                          setImageValid(true);
                        }}
                      />
                    </Box>
                  </Grid>
                )}

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth variant="outlined" className={classes.formControl}>
                    <InputLabel>Categoria</InputLabel>
                    <Select
                      name="categoryId"
                      value={values.categoryId || ""}
                      onChange={handleChange}
                      label="Categoria"
                      className={classes.select}
                    >
                      <MenuItem value="">
                        <em>Nenhuma</em>
                      </MenuItem>
                      {categories.map((category) => (
                        <MenuItem key={category.id} value={category.id}>
                          {category.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth variant="outlined" className={classes.formControl}>
                    <InputLabel>Tipo</InputLabel>
                    <Select
                      name="type"
                      value={values.type || "physical"}
                      onChange={handleChange}
                      label="Tipo"
                      className={classes.select}
                    >
                      <MenuItem value="physical">Produto Físico</MenuItem>
                      <MenuItem value="service">Serviço</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={4}>
                  <FormControl fullWidth variant="outlined" className={classes.formControl}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={values.isAvailable !== false}
                          onChange={(e) => setFieldValue("isAvailable", e.target.checked)}
                          color="primary"
                        />
                      }
                      label={
                        <Box display="flex" alignItems="center" gap={1}>
                          <Typography>Disponível</Typography>
                          {values.isAvailable !== false ? (
                            <Chip label="Ativo" size="small" color="primary" />
                          ) : (
                            <Chip label="Inativo" size="small" color="secondary" />
                          )}
                        </Box>
                      }
                    />
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={4}>
                  <FormControl fullWidth variant="outlined" className={classes.formControl}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={values.isHighlighted || false}
                          onChange={(e) => setFieldValue("isHighlighted", e.target.checked)}
                          color="primary"
                        />
                      }
                      label={
                        <Box display="flex" alignItems="center" gap={1}>
                          <Typography>Destacar</Typography>
                          {values.isHighlighted ? (
                            <Chip label="Sim" size="small" color="primary" />
                          ) : (
                            <Chip label="Não" size="small" color="default" />
                          )}
                        </Box>
                      }
                    />
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={4}>
                  <FormControl fullWidth variant="outlined" className={classes.formControl}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={values.isPromotion || false}
                          onChange={(e) => setFieldValue("isPromotion", e.target.checked)}
                          color="primary"
                        />
                      }
                      label={
                        <Box display="flex" alignItems="center" gap={1}>
                          <Typography>Em Promoção</Typography>
                          {values.isPromotion ? (
                            <Chip label="Sim" size="small" color="primary" />
                          ) : (
                            <Chip label="Não" size="small" color="default" />
                          )}
                        </Box>
                      }
                    />
                  </FormControl>
                </Grid>
              </Grid>
            </Form>
          </StandardModal>
        )}
      </Formik>
    </div>
  );
};

export default ProductModal;

