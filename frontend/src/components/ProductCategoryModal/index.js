import React, { useState, useEffect, useContext } from "react";
import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";

import { makeStyles } from "@material-ui/core/styles";
import {
  TextField,
  FormControl,
  Grid,
  Typography,
  Box,
  FormControlLabel,
  Switch,
  CircularProgress,
  Chip,
  InputLabel,
  Select,
  MenuItem,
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
}));

const CategorySchema = Yup.object().shape({
  name: Yup.string().min(2, "Muito curto!").max(200, "Muito longo!").required("Obrigatório"),
  description: Yup.string().max(1000, "Muito longo!"),
  image: Yup.string().url("URL inválida"),
  order: Yup.number().min(0, "Ordem deve ser maior ou igual a zero"),
});

const ProductCategoryModal = ({ open, onClose, categoryId, resetPagination }) => {
  const classes = useStyles();
  const theme = useTheme();
  const toast = useToast();
  const { user } = useContext(AuthContext);

  const [category, setCategory] = useState({
    name: "",
    description: "",
    image: "",
    order: 0,
    isActive: true,
    parentId: null,
  });

  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageValid, setImageValid] = useState(null); // null, true, false
  const [imageLoading, setImageLoading] = useState(false);
  const [parentCategories, setParentCategories] = useState([]);
  const [loadingParents, setLoadingParents] = useState(false);

  useEffect(() => {
    if (open) {
      fetchParentCategories();
      if (categoryId) {
        fetchCategory();
      } else {
        setCategory({
          name: "",
          description: "",
          image: "",
          order: 0,
          isActive: true,
          parentId: null,
        });
        setImageValid(null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, open]);

  const fetchParentCategories = async () => {
    try {
      setLoadingParents(true);
      const { data } = await api.get("/product-categories/", {
        params: { pageNumber: 1, includeChildren: true },
      });
      // Filtrar a própria categoria se estiver editando
      const filtered = categoryId
        ? (data.records || []).filter((cat) => cat.id !== categoryId)
        : data.records || [];
      setParentCategories(filtered);
    } catch (err) {
      console.error("Erro ao carregar categorias pai:", err);
    } finally {
      setLoadingParents(false);
    }
  };

  // Validar URL da imagem em tempo real
  useEffect(() => {
    const validateImageUrl = async () => {
      const imageUrl = category.image?.trim();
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
  }, [category.image]);

  const fetchCategory = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/product-categories/${categoryId}`);
      setCategory(data);
    } catch (err) {
      toastError(err, toast);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCategory = async (values) => {
    try {
      setIsSubmitting(true);
      if (categoryId) {
        await api.put(`/product-categories/${categoryId}`, values);
        toast.success("Categoria atualizada com sucesso");
      } else {
        await api.post("/product-categories/", values);
        toast.success("Categoria criada com sucesso");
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
        key={categoryId || "new"}
        initialValues={category}
        enableReinitialize={true}
        validationSchema={CategorySchema}
        onSubmit={handleSaveCategory}
      >
        {({ values, errors, touched, handleChange }) => (
          <StandardModal
            open={open}
            onClose={onClose}
            onConfirm={() => {
              document
                .getElementById("categoryModalForm")
                .dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
            }}
            title={categoryId ? "Editar Categoria" : "Nova Categoria"}
            maxWidth="sm"
            primaryButton={{
              text: categoryId ? "Salvar Alterações" : "Criar Categoria",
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
            <Form id="categoryModalForm">
              <Grid container spacing={2} className={classes.formContainer}>
                <Grid item xs={12}>
                  <FormControl fullWidth variant="outlined" className={classes.formControl}>
                    <TextField
                      label="Nome da Categoria"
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
                    <TextField
                      label="Ordem"
                      name="order"
                      type="number"
                      value={values.order || 0}
                      onChange={handleChange}
                      error={touched.order && Boolean(errors.order)}
                      helperText={touched.order && errors.order || "Ordem de exibição (menor número aparece primeiro)"}
                      variant="outlined"
                      className={classes.textField}
                      InputProps={{
                        inputProps: {
                          min: 0,
                        },
                      }}
                    />
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth variant="outlined" className={classes.formControl}>
                    <InputLabel>Categoria Pai (Opcional)</InputLabel>
                    <Select
                      value={values.parentId || ""}
                      onChange={(e) => {
                        handleChange({
                          target: {
                            name: "parentId",
                            value: e.target.value === "" ? null : e.target.value,
                          },
                        });
                      }}
                      label="Categoria Pai (Opcional)"
                      disabled={loadingParents}
                    >
                      <MenuItem value="">
                        <em>Nenhuma (Categoria Raiz)</em>
                      </MenuItem>
                      {parentCategories
                        .filter((cat) => !cat.parentId) // Apenas categorias raiz podem ser pais
                        .map((parent) => (
                          <MenuItem key={parent.id} value={parent.id}>
                            {parent.name}
                          </MenuItem>
                        ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth variant="outlined" className={classes.formControl}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={values.isActive !== false}
                          onChange={(e) => {
                            handleChange({
                              target: {
                                name: "isActive",
                                value: e.target.checked,
                              },
                            });
                          }}
                          color="primary"
                        />
                      }
                      label={
                        <Box display="flex" alignItems="center" gap={1}>
                          <Typography>Categoria Ativa</Typography>
                          {values.isActive !== false ? (
                            <Chip label="Ativa" size="small" color="primary" />
                          ) : (
                            <Chip label="Inativa" size="small" color="secondary" />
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

export default ProductCategoryModal;

