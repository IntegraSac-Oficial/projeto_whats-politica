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
} from "@material-ui/core";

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
  const toast = useToast();
  const { user } = useContext(AuthContext);

  const [category, setCategory] = useState({
    name: "",
    description: "",
    image: "",
    order: 0,
    isActive: true,
  });

  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (categoryId) {
      fetchCategory();
    } else {
      setCategory({
        name: "",
        description: "",
        image: "",
        order: 0,
        isActive: true,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, open]);

  const fetchCategory = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/product-categories/${categoryId}`);
      setCategory(data);
    } catch (err) {
      toastError(err);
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
      toastError(err);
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
                      error={touched.image && Boolean(errors.image)}
                      helperText={touched.image && errors.image || "Cole a URL da imagem"}
                      variant="outlined"
                      className={classes.textField}
                    />
                  </FormControl>
                </Grid>

                {values.image && (
                  <Grid item xs={12}>
                    <Box display="flex" justifyContent="center" mb={2}>
                      <img
                        src={values.image}
                        alt="Preview"
                        style={{
                          maxWidth: "100%",
                          maxHeight: 150,
                          borderRadius: 8,
                          objectFit: "contain",
                        }}
                        onError={(e) => {
                          e.target.style.display = "none";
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
                      helperText={touched.order && errors.order}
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
              </Grid>
            </Form>
          </StandardModal>
        )}
      </Formik>
    </div>
  );
};

export default ProductCategoryModal;

